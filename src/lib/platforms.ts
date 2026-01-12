import type { Platform } from "./types";

export interface PlatformConstraints {
  maxFileSize?: number; // in bytes
  maxDuration?: number; // in seconds
  maxResolution?: { width: number; height: number };
  maxFrameRate?: number;
  recommendedResolution?: { width: number; height: number };
  recommendedBitrate?: number; // in bps
  recommendedCrf?: number;
  aspectRatio?: string[];
  codec?: string[];
  audioCodec?: string[];
  container?: string[];
  description: string;
  useCase: string;
  prioritizeFastStart: boolean;
  removeAudioByDefault: boolean;
}

export const PLATFORM_CONSTRAINTS: Record<Platform, PlatformConstraints> = {
  "web-balanced": {
    recommendedResolution: { width: 1920, height: 1080 },
    recommendedBitrate: 4_000_000,
    recommendedCrf: 23,
    codec: ["h264", "av1", "vp9"],
    audioCodec: ["aac", "opus"],
    container: ["mp4", "webm"],
    description: "Balanced optimization for general web use",
    useCase: "Standard web videos with good quality and reasonable file size",
    prioritizeFastStart: true,
    removeAudioByDefault: false,
  },
  "web-quality": {
    recommendedResolution: { width: 1920, height: 1080 },
    recommendedBitrate: 8_000_000,
    recommendedCrf: 18,
    codec: ["h264", "av1", "vp9"],
    audioCodec: ["aac", "opus"],
    container: ["mp4", "webm"],
    description: "High quality optimization for premium content",
    useCase: "Portfolio videos, product showcases, high-fidelity content",
    prioritizeFastStart: true,
    removeAudioByDefault: false,
  },
  "web-small": {
    recommendedResolution: { width: 1280, height: 720 },
    recommendedBitrate: 1_500_000,
    recommendedCrf: 28,
    codec: ["h264", "av1", "vp9"],
    audioCodec: ["aac", "opus"],
    container: ["mp4", "webm"],
    description: "Aggressive compression for fast loading",
    useCase: "Mobile-first sites, slow connections, bandwidth-conscious delivery",
    prioritizeFastStart: true,
    removeAudioByDefault: false,
  },
  "web-maximum-compatibility": {
    recommendedResolution: { width: 1280, height: 720 },
    recommendedBitrate: 3_000_000,
    recommendedCrf: 23,
    maxFrameRate: 30,
    codec: ["h264"],
    audioCodec: ["aac"],
    container: ["mp4"],
    description: "Maximum browser and device compatibility",
    useCase: "Wide audience including older devices, embedded players, email",
    prioritizeFastStart: true,
    removeAudioByDefault: false,
  },
  "web-background": {
    recommendedResolution: { width: 1920, height: 1080 },
    recommendedBitrate: 2_500_000,
    recommendedCrf: 26,
    codec: ["h264", "av1", "vp9"],
    audioCodec: [],
    container: ["mp4", "webm"],
    description: "Muted background videos that autoplay and loop",
    useCase: "Hero sections, ambient backgrounds, decorative videos",
    prioritizeFastStart: true,
    removeAudioByDefault: true,
  },
  "web-hero": {
    recommendedResolution: { width: 1920, height: 1080 },
    recommendedBitrate: 5_000_000,
    recommendedCrf: 22,
    codec: ["h264", "av1", "vp9"],
    audioCodec: ["aac", "opus"],
    container: ["mp4", "webm"],
    description: "Above-the-fold hero videos with fast start priority",
    useCase: "Landing page heroes, product intros, attention-grabbing content",
    prioritizeFastStart: true,
    removeAudioByDefault: false,
  },
};

export const WEB_VIDEO_BEST_PRACTICES = {
  formats: {
    primary: {
      modern: {
        codec: "AV1",
        container: "mp4",
        encoder: "libsvtav1",
        browserSupport: "Chrome 70+, Firefox 67+, Edge 79+, Safari 17+ (with hardware)",
        compressionAdvantage: "30-50% smaller than H.264 at same quality",
      },
      alternative: {
        codec: "VP9",
        container: "webm",
        encoder: "libvpx-vp9",
        browserSupport: "Chrome 29+, Firefox 28+, Edge 79+, Safari 14.1+",
        compressionAdvantage: "25-35% smaller than H.264 at same quality",
      },
    },
    fallback: {
      codec: "H.264",
      container: "mp4",
      encoder: "libx264",
      browserSupport: "98%+ of all browsers",
      profile: "high",
      level: "4.1",
    },
  },
  essentialFlags: {
    fastStart: "-movflags +faststart",
    pixelFormat: "-pix_fmt yuv420p",
    stripMetadata: "-map_metadata -1",
  },
  crfRecommendations: {
    h264: { quality: 18, balanced: 23, small: 28 },
    h265: { quality: 20, balanced: 26, small: 32 },
    vp9: { quality: 24, balanced: 32, small: 40 },
    av1: { quality: 22, balanced: 30, small: 38 },
  },
  audioRecommendations: {
    aac: { bitrate: "128k", sampleRate: 48000 },
    opus: { bitrate: "96k", sampleRate: 48000 },
  },
  scalingRules: {
    mobile: { maxWidth: 720, description: "720p for mobile-first" },
    desktop: { maxWidth: 1080, description: "1080p for standard desktop" },
    retina: { maxWidth: 1440, description: "1440p for high-DPI displays" },
  },
};

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatBitrate(bps: number): string {
  if (bps >= 1_000_000) {
    return `${(bps / 1_000_000).toFixed(1)} Mbps`;
  }
  if (bps >= 1_000) {
    return `${(bps / 1_000).toFixed(0)} kbps`;
  }
  return `${bps} bps`;
}

export function generateHtmlVideoSnippet(
  primarySrc: string,
  fallbackSrc: string,
  options: {
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    controls?: boolean;
    poster?: string;
    width?: number;
    height?: number;
    preload?: "none" | "metadata" | "auto";
  } = {},
): string {
  const {
    autoplay = false,
    loop = false,
    muted = false,
    controls = true,
    poster,
    width,
    height,
    preload = "metadata",
  } = options;

  const attrs: string[] = [];
  if (autoplay) attrs.push("autoplay");
  if (loop) attrs.push("loop");
  if (muted) attrs.push("muted");
  if (controls) attrs.push("controls");
  if (poster) attrs.push(`poster="${poster}"`);
  if (width) attrs.push(`width="${width}"`);
  if (height) attrs.push(`height="${height}"`);
  attrs.push(`preload="${preload}"`);
  attrs.push("playsinline");

  const primaryType = primarySrc.endsWith(".webm")
    ? "video/webm"
    : primarySrc.includes(".av1.")
      ? "video/mp4; codecs=av01.0.05M.08"
      : "video/mp4";

  const fallbackType = "video/mp4";

  return `<video ${attrs.join(" ")}>
  <source src="${primarySrc}" type="${primaryType}">
  <source src="${fallbackSrc}" type="${fallbackType}">
  Your browser does not support the video tag.
</video>`;
}
