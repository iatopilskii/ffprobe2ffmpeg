export type ContentType =
  | "auto"
  | "live-action"
  | "animation"
  | "screencast"
  | "talking-head"
  | "sports"
  | "film"
  | "music-video"
  | "gaming";

export type Platform =
  | "web-balanced"
  | "web-quality"
  | "web-small"
  | "web-maximum-compatibility"
  | "web-background"
  | "web-hero";

export type Priority = "balanced" | "quality" | "size";

export type HardwareAccel = "none" | "nvenc" | "videotoolbox" | "amf" | "qsv";

export type OutputCodec = "auto" | "h264" | "h265" | "vp9" | "av1";

export type OutputStrategy = "single" | "multi-format";

export interface AnalyzeOptions {
  priority: Priority;
  keepOriginalAudio: boolean;
  removeAudio: boolean;
  twoPass: boolean;
  maxCompatibility: boolean;
  hardwareAccel: HardwareAccel;
  outputCodec: OutputCodec;
  outputStrategy: OutputStrategy;
  generateHtmlSnippet: boolean;
}

export interface FFprobeStream {
  index: number;
  codec_name: string;
  codec_long_name?: string;
  codec_type: "video" | "audio" | "subtitle" | "data";
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  bit_rate?: string;
  pix_fmt?: string;
  channels?: number;
  channel_layout?: string;
  sample_rate?: string;
  duration?: string;
  [key: string]: unknown;
}

export interface FFprobeFormat {
  filename?: string;
  format_name: string;
  format_long_name?: string;
  duration: string;
  size: string;
  bit_rate: string;
  [key: string]: unknown;
}

export interface FFprobeOutput {
  streams: FFprobeStream[];
  format: FFprobeFormat;
}

export interface AnalyzeRequest {
  ffprobeData: FFprobeOutput;
  contentType: ContentType;
  targetPlatform: Platform;
  options: AnalyzeOptions;
}

export interface CommandPart {
  flag: string;
  value?: string;
  explanation: string;
}

export interface VideoAnalysis {
  codec: string;
  codecLongName?: string;
  resolution: string;
  fps: number;
  bitrate: string;
  pixelFormat: string;
  isWebCompatible: boolean;
}

export interface AudioAnalysis {
  codec: string;
  channels: number;
  channelLayout: string;
  sampleRate: number;
  bitrate: string;
  isWebCompatible: boolean;
}

export interface InputAnalysis {
  detectedContentType: string;
  video: VideoAnalysis;
  audio: AudioAnalysis | null;
  container: string;
  duration: string;
  durationSeconds: number;
  fileSize: string;
  fileSizeBytes: number;
}

export interface OutputEstimate {
  estimatedSize: string;
  estimatedSizeBytes: number;
  qualityExpectation: "near-original" | "high" | "good" | "acceptable" | "reduced";
  compressionRatio: string;
}

export interface CommandVariant {
  name: string;
  description: string;
  command: string;
  commandParts: CommandPart[];
}

export interface FormatOutput {
  codec: string;
  container: string;
  command: string;
  commandParts: CommandPart[];
  estimatedSize: string;
  browserSupport: string;
}

export interface AnalyzeResponse {
  command: string;
  commandParts: CommandPart[];
  variants: CommandVariant[];
  multiFormat?: {
    primary: FormatOutput;
    fallback: FormatOutput;
    htmlSnippet: string;
  };
  inputAnalysis: InputAnalysis;
  outputEstimate: OutputEstimate;
  warnings: string[];
}

export interface AnalyzeError {
  error: string;
  details?: string;
}

export const CONTENT_TYPE_OPTIONS: { value: ContentType; label: string; description: string }[] = [
  { value: "auto", label: "Auto-detect", description: "Let AI analyze and decide" },
  { value: "live-action", label: "Live action", description: "Real-world footage, movies, vlogs" },
  { value: "animation", label: "Animation / Cartoon", description: "Animated content, anime" },
  { value: "screencast", label: "Screen recording", description: "Tutorials, software demos" },
  { value: "talking-head", label: "Talking head", description: "Podcasts, interviews, webcam" },
  { value: "sports", label: "Sports / Action", description: "Fast motion, sports footage" },
  { value: "film", label: "Film / Cinema", description: "High-quality film content" },
  { value: "music-video", label: "Music video", description: "Music content with effects" },
  { value: "gaming", label: "Gaming", description: "Game footage, let's plays" },
];

export const PLATFORM_OPTIONS: { value: Platform; label: string; description: string }[] = [
  { value: "web-balanced", label: "Web (Balanced)", description: "Good quality and file size balance" },
  { value: "web-quality", label: "Web (High Quality)", description: "Prioritize visual quality" },
  { value: "web-small", label: "Web (Small File)", description: "Aggressive compression for fast loading" },
  {
    value: "web-maximum-compatibility",
    label: "Web (Max Compatibility)",
    description: "H.264 Baseline for all devices",
  },
  { value: "web-background", label: "Background Video", description: "Muted autoplay videos, loops" },
  { value: "web-hero", label: "Hero/Banner Video", description: "Above-the-fold, fast start priority" },
];

export const HARDWARE_ACCEL_OPTIONS: { value: HardwareAccel; label: string }[] = [
  { value: "none", label: "Software only (default)" },
  { value: "nvenc", label: "NVIDIA NVENC" },
  { value: "videotoolbox", label: "Apple VideoToolbox" },
  { value: "amf", label: "AMD AMF" },
  { value: "qsv", label: "Intel QuickSync" },
];

export const OUTPUT_CODEC_OPTIONS: { value: OutputCodec; label: string }[] = [
  { value: "auto", label: "Auto (H.264)" },
  { value: "h264", label: "H.264" },
  { value: "h265", label: "H.265/HEVC" },
  { value: "vp9", label: "VP9" },
  { value: "av1", label: "AV1" },
];

export const DEFAULT_OPTIONS: AnalyzeOptions = {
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
