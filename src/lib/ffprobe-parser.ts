import type { FFprobeOutput, FFprobeStream, FFprobeFormat } from './types';
import { formatBytes, formatDuration, formatBitrate } from './platforms';

export interface ParsedFFprobeData {
  isValid: boolean;
  error?: string;
  videoStream?: FFprobeStream;
  audioStream?: FFprobeStream;
  format?: FFprobeFormat;
  summary?: {
    resolution: string;
    codec: string;
    fps: string;
    bitrate: string;
    duration: string;
    fileSize: string;
    audioCodec?: string;
    audioChannels?: string;
  };
}

export function parseFFprobeJSON(input: string): ParsedFFprobeData {
  if (!input.trim()) {
    return { isValid: false, error: 'No input provided. Paste the ffprobe JSON output.' };
  }

  let parsed: FFprobeOutput;

  try {
    parsed = JSON.parse(input);
  } catch (e) {
    // Try to provide helpful context for JSON errors
    const errorMsg = e instanceof SyntaxError ? e.message : 'Invalid JSON';
    return { isValid: false, error: `Invalid JSON format: ${errorMsg}. Make sure you copied the complete ffprobe output.` };
  }

  // Validate basic structure
  if (typeof parsed !== 'object' || parsed === null) {
    return { isValid: false, error: 'JSON must be an object. Expected ffprobe output format.' };
  }

  if (!parsed.streams || !Array.isArray(parsed.streams)) {
    return { isValid: false, error: 'Missing "streams" array. Run ffprobe with -show_streams flag.' };
  }

  if (parsed.streams.length === 0) {
    return { isValid: false, error: 'Streams array is empty. The file may be corrupted or not a valid media file.' };
  }

  if (!parsed.format) {
    return { isValid: false, error: 'Missing "format" object. Run ffprobe with -show_format flag.' };
  }

  const videoStream = parsed.streams.find(s => s.codec_type === 'video');
  const audioStream = parsed.streams.find(s => s.codec_type === 'audio');

  if (!videoStream) {
    const streamTypes = parsed.streams.map(s => s.codec_type).filter(Boolean);
    return {
      isValid: false,
      error: `No video stream found. Found streams: ${streamTypes.length > 0 ? streamTypes.join(', ') : 'none'}. This tool requires a video file.`
    };
  }

  // Validate video dimensions are positive if present
  const width = videoStream.width;
  const height = videoStream.height;
  const hasValidDimensions = typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0;

  const resolution = hasValidDimensions
    ? `${width}x${height}`
    : 'Unknown';

  const fps = parseFrameRate(videoStream.r_frame_rate || videoStream.avg_frame_rate);

  // Safely parse bitrate, ensuring positive values
  const videoBitrateNum = videoStream.bit_rate ? parseInt(videoStream.bit_rate, 10) : NaN;
  const formatBitrateNum = parsed.format.bit_rate ? parseInt(parsed.format.bit_rate, 10) : NaN;

  const videoBitrate = !isNaN(videoBitrateNum) && videoBitrateNum > 0
    ? formatBitrate(videoBitrateNum)
    : !isNaN(formatBitrateNum) && formatBitrateNum > 0
      ? formatBitrate(formatBitrateNum)
      : 'Unknown';

  // Safely parse duration, ensuring positive values
  const durationNum = parsed.format.duration ? parseFloat(parsed.format.duration) : NaN;
  const duration = !isNaN(durationNum) && durationNum > 0
    ? formatDuration(durationNum)
    : 'Unknown';

  // Safely parse file size, ensuring positive values
  const fileSizeNum = parsed.format.size ? parseInt(parsed.format.size, 10) : NaN;
  const fileSize = !isNaN(fileSizeNum) && fileSizeNum > 0
    ? formatBytes(fileSizeNum)
    : 'Unknown';

  const summary: ParsedFFprobeData['summary'] = {
    resolution,
    codec: videoStream.codec_name || 'Unknown',
    fps: fps !== null && fps > 0 ? `${fps} fps` : 'Unknown',
    bitrate: videoBitrate,
    duration,
    fileSize,
  };

  if (audioStream) {
    summary.audioCodec = audioStream.codec_name;
    const channels = audioStream.channels;
    summary.audioChannels = typeof channels === 'number' && channels > 0
      ? `${channels}ch`
      : audioStream.channel_layout || undefined;
  }

  return {
    isValid: true,
    videoStream,
    audioStream,
    format: parsed.format,
    summary,
  };
}

function parseFrameRate(frameRate?: string): number | null {
  if (!frameRate) return null;

  const parts = frameRate.split('/');
  if (parts.length === 2) {
    const num = parseInt(parts[0], 10);
    const den = parseInt(parts[1], 10);
    // Ensure both values are valid and denominator is not zero
    if (!isNaN(num) && !isNaN(den) && den !== 0 && num >= 0) {
      const fps = Math.round((num / den) * 100) / 100;
      // Return null if result is NaN, infinite, or unreasonably high
      if (!isNaN(fps) && isFinite(fps) && fps > 0 && fps <= 1000) {
        return fps;
      }
    }
    return null;
  }

  const parsed = parseFloat(frameRate);
  // Validate parsed value is reasonable
  if (!isNaN(parsed) && isFinite(parsed) && parsed > 0 && parsed <= 1000) {
    return parsed;
  }
  return null;
}

export function validateFFprobeData(data: FFprobeOutput): string[] {
  const errors: string[] = [];

  if (!data.streams || data.streams.length === 0) {
    errors.push('No streams found in the file');
  }

  const videoStream = data.streams?.find(s => s.codec_type === 'video');
  if (!videoStream) {
    errors.push('No video stream found');
  }

  if (!data.format) {
    errors.push('No format information found');
  }

  return errors;
}

export const EXAMPLE_FFPROBE_OUTPUT = {
  standard: `{
  "streams": [
    {
      "index": 0,
      "codec_name": "h264",
      "codec_long_name": "H.264 / AVC / MPEG-4 AVC / MPEG-4 part 10",
      "codec_type": "video",
      "width": 1920,
      "height": 1080,
      "r_frame_rate": "30/1",
      "avg_frame_rate": "30/1",
      "bit_rate": "8500000",
      "pix_fmt": "yuv420p",
      "level": 40
    },
    {
      "index": 1,
      "codec_name": "aac",
      "codec_long_name": "AAC (Advanced Audio Coding)",
      "codec_type": "audio",
      "channels": 2,
      "channel_layout": "stereo",
      "sample_rate": "48000",
      "bit_rate": "128000"
    }
  ],
  "format": {
    "filename": "video.mp4",
    "format_name": "mov,mp4,m4a,3gp,3g2,mj2",
    "format_long_name": "QuickTime / MOV",
    "duration": "120.000000",
    "size": "130000000",
    "bit_rate": "8666666"
  }
}`,
  prores4k: `{
  "streams": [
    {
      "index": 0,
      "codec_name": "prores",
      "codec_long_name": "Apple ProRes (iCodec Pro)",
      "codec_type": "video",
      "width": 3840,
      "height": 2160,
      "r_frame_rate": "24/1",
      "bit_rate": "450000000",
      "pix_fmt": "yuv422p10le"
    },
    {
      "index": 1,
      "codec_name": "pcm_s24le",
      "codec_type": "audio",
      "channels": 2,
      "sample_rate": "48000",
      "bit_rate": "2304000"
    }
  ],
  "format": {
    "filename": "footage.mov",
    "format_name": "mov,mp4,m4a,3gp,3g2,mj2",
    "duration": "60.000000",
    "size": "3400000000",
    "bit_rate": "453333333"
  }
}`,
  screenRecording: `{
  "streams": [
    {
      "index": 0,
      "codec_name": "h264",
      "codec_type": "video",
      "width": 2560,
      "height": 1440,
      "r_frame_rate": "60/1",
      "bit_rate": "12000000",
      "pix_fmt": "yuv420p"
    }
  ],
  "format": {
    "filename": "screen.mp4",
    "format_name": "mov,mp4,m4a,3gp,3g2,mj2",
    "duration": "300.000000",
    "size": "450000000",
    "bit_rate": "12000000"
  }
}`,
};
