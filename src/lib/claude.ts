import type { AnalyzeRequest, AnalyzeResponse, AnalyzeOptions, ContentType, Platform, FFprobeOutput } from "./types";
import { PLATFORM_CONSTRAINTS } from "./platforms";

// Maximum length for string fields to prevent prompt injection
const MAX_STRING_LENGTH = 100;
const MAX_STREAMS = 20;

/**
 * Sanitize a string value to prevent prompt injection.
 * Removes control characters and limits length.
 */
function sanitizeString(value: unknown, maxLength: number = MAX_STRING_LENGTH): string | undefined {
  if (value === undefined || value === null) return undefined;
  const str = String(value)
    // Remove control characters and newlines that could break JSON/prompt structure
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Remove backticks that could close code fences
    .replace(/`/g, "'")
    // Limit length
    .slice(0, maxLength);
  return str || undefined;
}

/**
 * Sanitize a numeric value, ensuring it's a valid finite number.
 */
function sanitizeNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  const num = typeof value === 'number' ? value : parseFloat(String(value));
  if (!isFinite(num) || isNaN(num)) return undefined;
  return num;
}

/**
 * Sanitize ffprobe data to prevent prompt injection attacks.
 * Only includes known safe fields with strict validation.
 */
function sanitizeFFprobeData(data: FFprobeOutput): object {
  return {
    streams: data.streams.slice(0, MAX_STREAMS).map(s => ({
      index: sanitizeNumber(s.index),
      codec_name: sanitizeString(s.codec_name, 50),
      codec_long_name: sanitizeString(s.codec_long_name, 100),
      codec_type: ['video', 'audio', 'subtitle', 'data'].includes(s.codec_type) ? s.codec_type : undefined,
      width: sanitizeNumber(s.width),
      height: sanitizeNumber(s.height),
      r_frame_rate: sanitizeString(s.r_frame_rate, 20),
      avg_frame_rate: sanitizeString(s.avg_frame_rate, 20),
      bit_rate: sanitizeString(s.bit_rate, 20),
      pix_fmt: sanitizeString(s.pix_fmt, 30),
      channels: sanitizeNumber(s.channels),
      channel_layout: sanitizeString(s.channel_layout, 30),
      sample_rate: sanitizeString(s.sample_rate, 20),
      duration: sanitizeString(s.duration, 20),
      level: sanitizeNumber(s.level),
    })).filter(s => s.codec_type), // Only include streams with valid codec_type
    format: {
      filename: sanitizeString(data.format.filename, 200),
      format_name: sanitizeString(data.format.format_name, 100),
      format_long_name: sanitizeString(data.format.format_long_name, 100),
      duration: sanitizeString(data.format.duration, 20),
      size: sanitizeString(data.format.size, 20),
      bit_rate: sanitizeString(data.format.bit_rate, 20),
    }
  };
}

export function buildUserPrompt(request: AnalyzeRequest): string {
  const { ffprobeData, contentType, targetPlatform, options } = request;
  const constraints = PLATFORM_CONSTRAINTS[targetPlatform];

  // Sanitize user-provided data before including in prompt
  const sanitizedData = sanitizeFFprobeData(ffprobeData);

  let prompt = `## Web Video Optimization Request

### FFprobe Output
\`\`\`json
${JSON.stringify(sanitizedData, null, 2)}
\`\`\`

### Target Settings
- Content Type: ${contentType === "auto" ? "Auto-detect from video characteristics" : contentType}
- Web Optimization Target: ${targetPlatform}
`;

  if (constraints) {
    prompt += `
### Platform Configuration
- Description: ${constraints.description}
- Use Case: ${constraints.useCase}
`;
    if (constraints.recommendedResolution) {
      prompt += `- Recommended Resolution: ${constraints.recommendedResolution.width}x${constraints.recommendedResolution.height}\n`;
    }
    if (constraints.recommendedBitrate) {
      prompt += `- Recommended Bitrate: ${Math.round(constraints.recommendedBitrate / 1000)}kbps\n`;
    }
    if (constraints.recommendedCrf) {
      prompt += `- Recommended CRF: ${constraints.recommendedCrf}\n`;
    }
    if (constraints.removeAudioByDefault) {
      prompt += `- Audio: Remove by default (background video)\n`;
    }
    if (constraints.prioritizeFastStart) {
      prompt += `- Fast Start: Required for web playback\n`;
    }
  }

  prompt += `
### User Preferences
- Quality Priority: ${options.priority}
- Keep Original Audio: ${options.keepOriginalAudio}
- Remove Audio: ${options.removeAudio}
- Two-Pass Encoding: ${options.twoPass}
- Maximum Compatibility Mode: ${options.maxCompatibility}
- Hardware Acceleration: ${options.hardwareAccel === "none" ? "Software only" : options.hardwareAccel.toUpperCase()}
- Output Codec Preference: ${options.outputCodec === "auto" ? "Auto (AV1 for modern, H.264 for fallback)" : options.outputCodec.toUpperCase()}
- Output Strategy: ${options.outputStrategy}
- Generate HTML Snippet: ${options.generateHtmlSnippet}

### Special Instructions
`;

  if (options.outputStrategy === "multi-format") {
    prompt += `- Generate BOTH a modern format (AV1 preferred, VP9 as alternative) AND an H.264 fallback
- Include the multiFormat object with primary (AV1/VP9) and fallback (H.264) commands
- Include an HTML5 video snippet showing proper source fallback order
- Primary format should use libsvtav1 with appropriate CRF/QP
- Fallback format should use libx264 with -profile:v high -level 4.1
`;
  } else {
    prompt += `- Generate a single optimized command using the specified codec
`;
  }

  if (options.maxCompatibility) {
    prompt += `- Use H.264 Baseline profile only for maximum device compatibility
- Ignore multi-format setting, output single H.264 file only
`;
  }

  if (targetPlatform === "web-background") {
    prompt += `- This is a background/ambient video - remove audio unless explicitly requested
- Optimize for looping playback
- Higher compression is acceptable (CRF 26-30)
`;
  }

  if (targetPlatform === "web-hero") {
    prompt += `- This is an above-the-fold hero video - fast start is critical
- Prioritize initial load performance
- Consider shorter keyframe intervals for faster seeking
`;
  }

  prompt += `
Please analyze this video and generate optimized ffmpeg commands for web delivery. Respond ONLY with valid JSON matching the specified format.`;

  return prompt;
}

export async function analyzeVideo(request: AnalyzeRequest): Promise<AnalyzeResponse> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.details || error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export function getDefaultOptions(): AnalyzeOptions {
  return {
    priority: "balanced",
    keepOriginalAudio: false,
    removeAudio: false,
    twoPass: false,
    maxCompatibility: false,
    hardwareAccel: "none",
    outputCodec: "auto",
    outputStrategy: "multi-format",
    generateHtmlSnippet: true,
  };
}

export function getDefaultContentType(): ContentType {
  return "auto";
}

export function getDefaultPlatform(): Platform {
  return "web-balanced";
}
