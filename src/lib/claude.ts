import type { AnalyzeRequest, AnalyzeResponse, AnalyzeOptions, ContentType, Platform } from "./types";
import { PLATFORM_CONSTRAINTS } from "./platforms";

export function buildUserPrompt(request: AnalyzeRequest): string {
  const { ffprobeData, contentType, targetPlatform, options } = request;
  const constraints = PLATFORM_CONSTRAINTS[targetPlatform];

  let prompt = `## Web Video Optimization Request

### FFprobe Output
\`\`\`json
${JSON.stringify(ffprobeData, null, 2)}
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

export async function analyzeVideo(request: AnalyzeRequest, apiKey: string): Promise<AnalyzeResponse> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey && { "x-api-key": apiKey }),
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP ${response.status}`);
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
