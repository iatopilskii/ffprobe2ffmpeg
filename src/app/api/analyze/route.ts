import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "@/lib/prompts";
import { buildUserPrompt } from "@/lib/claude";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  CommandPart,
  InputAnalysis,
} from "@/lib/types";

// Request size limit (1MB)
const MAX_REQUEST_SIZE = 1024 * 1024;

// API timeout (90 seconds - Claude can take a while for complex analysis)
const API_TIMEOUT_MS = 90000;

// Simple in-memory rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const RATE_LIMIT_MAX_ENTRIES = 10000; // Prevent unbounded growth
let lastCleanup = Date.now();
const CLEANUP_INTERVAL_MS = 60000; // Clean up every minute

// Simple in-memory cache for responses
const responseCache = new Map<
  string,
  { response: AnalyzeResponse; timestamp: number }
>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Get client IP address with security considerations.
 * Note: x-forwarded-for can be spoofed in direct connections.
 * This implementation is suitable when deployed behind trusted proxies
 * (Vercel, Cloudflare, AWS ALB) that set these headers correctly.
 */
function getClientIP(request: NextRequest): string {
  // Vercel-specific header (most reliable when on Vercel)
  const vercelForwardedFor = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwardedFor) {
    return vercelForwardedFor.split(",")[0]?.trim() || "unknown";
  }

  // Cloudflare-specific header
  const cfConnectingIP = request.headers.get("cf-connecting-ip");
  if (cfConnectingIP) {
    return cfConnectingIP.trim();
  }

  // Standard forwarded-for (take first IP, which is the client)
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  // Fallback
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Clean up expired rate limit entries to prevent memory leaks.
 */
function cleanupRateLimitMap(): void {
  const now = Date.now();
  
  // Only cleanup periodically
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) {
    return;
  }
  lastCleanup = now;

  // Remove expired entries
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) {
      rateLimitMap.delete(ip);
    }
  }

  // If still too many entries, remove oldest ones
  if (rateLimitMap.size > RATE_LIMIT_MAX_ENTRIES) {
    const entriesToRemove = rateLimitMap.size - RATE_LIMIT_MAX_ENTRIES;
    const iterator = rateLimitMap.keys();
    for (let i = 0; i < entriesToRemove; i++) {
      const key = iterator.next().value;
      if (key) rateLimitMap.delete(key);
    }
  }
}

function checkRateLimit(clientIP: string): {
  allowed: boolean;
  retryAfter?: number;
} {
  // Clean up expired entries periodically
  cleanupRateLimitMap();

  const now = Date.now();
  const record = rateLimitMap.get(clientIP);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(clientIP, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true };
  }

  if (record.count >= RATE_LIMIT_REQUESTS) {
    return {
      allowed: false,
      retryAfter: Math.ceil((record.resetTime - now) / 1000),
    };
  }

  record.count++;
  return { allowed: true };
}

function getCacheKey(body: AnalyzeRequest): string {
  return JSON.stringify({
    ffprobe: body.ffprobeData,
    contentType: body.contentType,
    platform: body.targetPlatform,
    options: body.options,
  });
}

function getCachedResponse(key: string): AnalyzeResponse | null {
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.response;
  }
  if (cached) {
    responseCache.delete(key);
  }
  return null;
}

function setCachedResponse(key: string, response: AnalyzeResponse): void {
  // Limit cache size to prevent memory issues
  if (responseCache.size > 100) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(key, { response, timestamp: Date.now() });
}

// Type guard for validating AI response structure
function isValidCommandPart(obj: unknown): obj is CommandPart {
  if (typeof obj !== "object" || obj === null) return false;
  const part = obj as Record<string, unknown>;
  return typeof part.flag === "string" && typeof part.explanation === "string";
}

function isValidInputAnalysis(obj: unknown): obj is InputAnalysis {
  if (typeof obj !== "object" || obj === null) return false;
  const analysis = obj as Record<string, unknown>;

  // Check required fields
  if (typeof analysis.detectedContentType !== "string") return false;
  if (typeof analysis.container !== "string") return false;
  if (typeof analysis.duration !== "string") return false;
  if (typeof analysis.fileSize !== "string") return false;

  // Check video object
  if (typeof analysis.video !== "object" || analysis.video === null)
    return false;
  const video = analysis.video as Record<string, unknown>;
  if (typeof video.codec !== "string") return false;
  if (typeof video.resolution !== "string") return false;

  return true;
}

function isValidAnalyzeResponse(obj: unknown): obj is AnalyzeResponse {
  if (typeof obj !== "object" || obj === null) return false;
  const response = obj as Record<string, unknown>;

  // Required fields
  if (typeof response.command !== "string" || response.command.length === 0)
    return false;
  if (!Array.isArray(response.commandParts)) return false;
  if (!response.commandParts.every(isValidCommandPart)) return false;
  if (!isValidInputAnalysis(response.inputAnalysis)) return false;
  if (!Array.isArray(response.warnings)) return false;

  // Optional multiFormat validation
  if (response.multiFormat !== undefined && response.multiFormat !== null) {
    const mf = response.multiFormat as Record<string, unknown>;
    if (typeof mf.primary !== "object" || typeof mf.fallback !== "object")
      return false;
  }

  return true;
}

export async function POST(request: NextRequest) {
  try {
    // Check request size
    const contentLength = request.headers.get("content-length");
    if (contentLength && parseInt(contentLength) > MAX_REQUEST_SIZE) {
      return NextResponse.json(
        { error: "Request too large", details: "Maximum request size is 1MB" },
        { status: 413 }
      );
    }

    // Check rate limit
    const clientIP = getClientIP(request);
    const rateCheck = checkRateLimit(clientIP);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded",
          details: `Too many requests. Try again in ${rateCheck.retryAfter} seconds.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfter) },
        }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "API key not configured",
          details:
            "Server administrator needs to set the ANTHROPIC_API_KEY environment variable.",
        },
        { status: 503 }
      );
    }

    const body: AnalyzeRequest = await request.json();

    if (!body.ffprobeData || !body.ffprobeData.streams) {
      return NextResponse.json(
        { error: "Invalid ffprobe data: missing streams array" },
        { status: 400 }
      );
    }

    if (!body.ffprobeData.format) {
      return NextResponse.json(
        { error: "Invalid ffprobe data: missing format object" },
        { status: 400 }
      );
    }

    const videoStream = body.ffprobeData.streams.find(
      (s) => s.codec_type === "video"
    );
    if (!videoStream) {
      return NextResponse.json(
        { error: "Invalid ffprobe data: no video stream found" },
        { status: 400 }
      );
    }

    // Check cache first
    const cacheKey = getCacheKey(body);
    const cachedResponse = getCachedResponse(cacheKey);
    if (cachedResponse) {
      return NextResponse.json(cachedResponse);
    }

    const client = new Anthropic({ apiKey });
    const userPrompt = buildUserPrompt(body);

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    let response;
    try {
      response = await client.messages.create(
        {
          model: "claude-sonnet-4-20250514",
          max_tokens: 4096,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }],
        },
        { signal: controller.signal }
      );
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return NextResponse.json(
          {
            error: "Request timeout",
            details: "The AI took too long to respond. Please try again.",
          },
          { status: 504 }
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }

    const content = response.content[0];
    if (!content || content.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    let jsonText = content.text.trim();

    // Handle markdown code fences
    const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonText = jsonMatch[1].trim();
    }

    let result: unknown;
    try {
      result = JSON.parse(jsonText);
    } catch {
      // Log the raw response server-side for debugging, but don't expose it
      console.error("Failed to parse Claude response as JSON. Raw response length:", content.text.length);
      return NextResponse.json(
        {
          error: "Processing error",
          details: "Unable to process the AI response. Please try again.",
        },
        { status: 500 }
      );
    }

    // Validate response structure
    if (!isValidAnalyzeResponse(result)) {
      // Log structure issue server-side for debugging
      console.error("Invalid AI response structure. Keys present:", Object.keys(result as object));
      return NextResponse.json(
        {
          error: "Processing error",
          details: "The AI response could not be validated. Please try again.",
        },
        { status: 500 }
      );
    }

    // Cache the valid response
    setCachedResponse(cacheKey, result);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Analysis error:", error);

    if (error instanceof Anthropic.AuthenticationError) {
      // Log detailed error server-side for debugging
      console.error("Anthropic authentication error:", error.message);
      return NextResponse.json(
        {
          error: "Authentication error",
          details: "Unable to authenticate with the AI service. Please contact the administrator.",
        },
        { status: 401 }
      );
    }

    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        {
          error: "Service busy",
          details: "The AI service is currently busy. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }

    // Log the actual error server-side for debugging, but don't expose to client
    console.error("Analysis error:", error instanceof Error ? error.message : error);
    
    return NextResponse.json(
      { 
        error: "Analysis failed", 
        details: "An unexpected error occurred while processing your request. Please try again." 
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  const hasServerKey = !!process.env.ANTHROPIC_API_KEY;

  // Return minimal information to avoid disclosing internal configuration
  return NextResponse.json({
    status: hasServerKey ? "ready" : "setup_required",
    ready: hasServerKey,
  });
}
