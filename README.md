# FFprobe2FFmpeg

A self-hosted web app that analyzes ffprobe JSON output and generates optimized ffmpeg commands specifically for **web video delivery**, powered by Claude AI.

## Features

- **Web-Focused Optimization**: Purpose-built for optimizing videos for web pages
- **Multi-Format Output**: Generate AV1/VP9 for modern browsers + H.264 fallback (progressive enhancement)
- **AI-Powered Analysis**: Uses Claude AI to analyze your video and generate optimal encoding settings
- **HTML5 Video Snippets**: Get ready-to-use `<video>` code with proper source fallbacks
- **Content-Aware Encoding**: Different encoding strategies for live-action, animation, screen recordings, etc.
- **Modern Codec Support**: AV1 (30-50% smaller files), VP9, H.265, and H.264
- **Multiple Output Variants**: Get recommended, fastest, and smallest file size options
- **Detailed Explanations**: Understand why each ffmpeg flag was chosen
- **Dark Mode**: Full dark mode support with system preference detection
- **Self-Hosted**: Run locally or on your server with your own Anthropic API key
- **Secure**: API key is configured server-side only, never exposed to users

## Web Video Best Practices (2025)

This tool implements modern web video optimization best practices:

- **Progressive Enhancement**: Serve AV1/VP9 to modern browsers, H.264 to older ones
- **Fast Start**: All outputs include `-movflags +faststart` for instant playback
- **Proper Pixel Format**: Always uses `-pix_fmt yuv420p` for compatibility
- **Metadata Stripping**: Removes unnecessary metadata to reduce file size
- **Content-Aware CRF**: Optimized quality settings for different content types

### Browser Support

| Codec | Browser Support | Compression |
|-------|-----------------|-------------|
| AV1 | Chrome 70+, Firefox 67+, Edge 79+, Safari 17+ | Best (30-50% smaller than H.264) |
| VP9 | Chrome 29+, Firefox 28+, Edge 79+, Safari 14.1+ | Very Good (25-35% smaller) |
| H.264 | 98%+ of all browsers | Universal fallback |

## Quick Start with Docker

1. Clone the repository:
```bash
git clone https://github.com/yourusername/ffprobe2ffmpeg.git
cd ffprobe2ffmpeg
```

2. Create a `.env` file with your Anthropic API key:
```bash
echo "ANTHROPIC_API_KEY=your-api-key-here" > .env
```

   Or create `.env` manually with:
   ```
   ANTHROPIC_API_KEY=sk-ant-api03-xxxxx
   ```

   > 📝 Get your API key at [console.anthropic.com](https://console.anthropic.com/settings/keys)

3. Build and run with Docker Compose:
```bash
docker-compose up -d
```

4. Open http://localhost:3000 in your browser

### Alternative: Pass API key directly

You can also pass the API key without a `.env` file:

```bash
ANTHROPIC_API_KEY=sk-ant-xxxxx docker-compose up -d
```

## Quick Start without Docker

1. Clone and install dependencies:
```bash
git clone https://github.com/yourusername/ffprobe2ffmpeg.git
cd ffprobe2ffmpeg
pnpm install
```

2. Create a `.env.local` file with your API key:
```bash
echo "ANTHROPIC_API_KEY=your_key_here" > .env.local
```

3. Run the development server:
```bash
pnpm dev
```

4. Open http://localhost:3000 in your browser

## Getting an Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in to your account
3. Navigate to Settings > API Keys
4. Create a new API key
5. Set it as `ANTHROPIC_API_KEY` in your `.env` file

## How to Get FFprobe Output

Run this command on your video file:

```bash
ffprobe -show_format -show_streams -print_format json your_video.mp4
```

Copy the entire JSON output and paste it into the app.

## Web Optimization Targets

| Target | Use Case | Recommended Settings |
|--------|----------|---------------------|
| **Web (Balanced)** | General web videos | CRF 23, 1080p, 4-5 Mbps |
| **Web (High Quality)** | Portfolio, product showcases | CRF 18, 1080p, 8+ Mbps |
| **Web (Small File)** | Mobile-first, slow connections | CRF 28, 720p, 1.5-2 Mbps |
| **Web (Max Compatibility)** | Older devices, embedded players | H.264 Baseline, 720p, 30fps |
| **Background Video** | Hero sections, ambient loops | No audio, CRF 26-30 |
| **Hero/Banner Video** | Above-the-fold, landing pages | Fast start priority, quality focus |

## Output Strategies

### Multi-Format (Recommended)
Generates two files for progressive enhancement:
- **Primary**: AV1 or VP9 for modern browsers (30-50% smaller)
- **Fallback**: H.264 for maximum compatibility (98%+ browsers)

Includes HTML5 video snippet:
```html
<video controls preload="metadata" playsinline>
  <source src="video.av1.mp4" type="video/mp4; codecs=av01.0.05M.08">
  <source src="video.h264.mp4" type="video/mp4">
</video>
```

### Single Format
Generates one optimized file with your chosen codec.

## Configuration Options

### Content Types
- **Auto-detect**: Let AI analyze and decide
- **Live action**: Real-world footage, movies, vlogs
- **Animation**: Cartoons, anime (higher CRF tolerance)
- **Screen recording**: Tutorials, demos
- **Talking head**: Podcasts, interviews
- **Sports/Action**: Fast motion (lower CRF for quality)
- **Film/Cinema**: High-quality film content
- **Music video**: Music content with effects
- **Gaming**: Game footage, let's plays

### Advanced Options
- **Quality Priority**: Balanced, prioritize quality, or prioritize size
- **Audio**: Keep original, remove, or re-encode (AAC/Opus)
- **Two-Pass Encoding**: Better compression at target bitrate
- **Hardware Acceleration**: NVIDIA NVENC, Apple VideoToolbox, AMD AMF, Intel QuickSync
- **Output Codec**: Auto, H.264, H.265/HEVC, VP9, AV1

## FFmpeg Command Examples

### Multi-Format Web Delivery (Recommended)

**Primary (AV1):**
```bash
ffmpeg -i input.mp4 -map_metadata -1 -c:a libopus -b:a 96k \
  -c:v libsvtav1 -crf 30 -preset 6 -pix_fmt yuv420p \
  -movflags +faststart \
  -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" \
  output.av1.mp4
```

**Fallback (H.264):**
```bash
ffmpeg -i input.mp4 -map_metadata -1 -c:a aac -b:a 128k \
  -c:v libx264 -crf 23 -preset slow -profile:v high -level 4.1 \
  -pix_fmt yuv420p -movflags +faststart \
  -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" \
  output.h264.mp4
```

### Background Video (No Audio)
```bash
ffmpeg -i input.mp4 -map_metadata -1 -an \
  -c:v libx264 -crf 26 -preset slow -profile:v main \
  -pix_fmt yuv420p -movflags +faststart \
  -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" \
  output.mp4
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI primitives
- **AI**: Claude API (claude-sonnet-4-20250514)
- **Deployment**: Docker / Docker Compose

## Project Structure

```
ffprobe2ffmpeg/
├── src/
│   ├── app/
│   │   ├── api/analyze/     # API route for Claude calls
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Main page
│   │   └── globals.css      # Global styles
│   ├── components/
│   │   ├── ui/              # Reusable UI components
│   │   ├── api-key-input.tsx  # API status display
│   │   ├── ffprobe-form.tsx
│   │   ├── result-display.tsx
│   │   ├── theme-provider.tsx
│   │   └── theme-toggle.tsx
│   ├── hooks/
│   │   └── use-api-key.ts   # Server API key check
│   └── lib/
│       ├── claude.ts        # Claude API service
│       ├── ffprobe-parser.ts
│       ├── platforms.ts     # Web optimization targets
│       ├── prompts.ts       # System prompt
│       ├── types.ts         # TypeScript interfaces
│       └── utils.ts
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | **Yes** | Your Anthropic API key. Get one at [console.anthropic.com](https://console.anthropic.com/settings/keys) |

## Development

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Run production build
pnpm start

# Lint code
pnpm lint
```

## Troubleshooting

### "Invalid JSON" error
Make sure you're pasting the complete ffprobe JSON output. It should start with `{` and include both `"streams"` and `"format"` objects.

### "No video stream found"
The input file might be audio-only. This tool requires a video stream.

### API Key errors
- Verify your API key is correct at [console.anthropic.com](https://console.anthropic.com/settings/keys)
- Check that your account has available credits
- Ensure there are no extra spaces in the key

### Docker build issues
- Make sure Docker is running
- Try `docker-compose build --no-cache` for a fresh build

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see [LICENSE](LICENSE) for details.
