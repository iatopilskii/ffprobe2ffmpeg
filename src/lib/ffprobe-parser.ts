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
    return { isValid: false, error: 'No input provided' };
  }

  let parsed: FFprobeOutput;

  try {
    parsed = JSON.parse(input);
  } catch {
    return { isValid: false, error: 'Invalid JSON format' };
  }

  if (!parsed.streams || !Array.isArray(parsed.streams)) {
    return { isValid: false, error: 'Missing "streams" array in ffprobe output' };
  }

  if (!parsed.format) {
    return { isValid: false, error: 'Missing "format" object in ffprobe output' };
  }

  const videoStream = parsed.streams.find(s => s.codec_type === 'video');
  const audioStream = parsed.streams.find(s => s.codec_type === 'audio');

  if (!videoStream) {
    return { isValid: false, error: 'No video stream found' };
  }

  const resolution = videoStream.width && videoStream.height
    ? `${videoStream.width}x${videoStream.height}`
    : 'Unknown';

  const fps = parseFrameRate(videoStream.r_frame_rate || videoStream.avg_frame_rate);

  const videoBitrate = videoStream.bit_rate
    ? formatBitrate(parseInt(videoStream.bit_rate, 10))
    : parsed.format.bit_rate
      ? formatBitrate(parseInt(parsed.format.bit_rate, 10))
      : 'Unknown';

  const duration = parsed.format.duration
    ? formatDuration(parseFloat(parsed.format.duration))
    : 'Unknown';

  const fileSize = parsed.format.size
    ? formatBytes(parseInt(parsed.format.size, 10))
    : 'Unknown';

  const summary: ParsedFFprobeData['summary'] = {
    resolution,
    codec: videoStream.codec_name || 'Unknown',
    fps: fps ? `${fps} fps` : 'Unknown',
    bitrate: videoBitrate,
    duration,
    fileSize,
  };

  if (audioStream) {
    summary.audioCodec = audioStream.codec_name;
    summary.audioChannels = audioStream.channels
      ? `${audioStream.channels}ch`
      : audioStream.channel_layout;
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
    if (den !== 0) {
      return Math.round((num / den) * 100) / 100;
    }
  }

  const parsed = parseFloat(frameRate);
  return isNaN(parsed) ? null : parsed;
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
