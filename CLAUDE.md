# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FFprobe2FFmpeg is a Next.js web app that takes ffprobe JSON output and uses Claude AI to generate optimized ffmpeg commands for web video delivery. Users paste ffprobe output, configure options (content type, target platform, codec preferences), and receive tailored ffmpeg commands with explanations.

## Commands

```bash
pnpm install      # Install dependencies
pnpm dev          # Start development server with Turbopack (http://localhost:3000)
pnpm build        # Production build
pnpm start        # Run production build
pnpm lint         # ESLint
```

Docker: `docker-compose up -d` (uses Dockerfile with standalone output)

## Architecture

### Data Flow
1. User pastes ffprobe JSON in `FFprobeForm` component
2. Form submits to `/api/analyze` route with content type, platform, and options
3. API route builds a prompt from user settings (`buildUserPrompt` in `src/lib/claude.ts`)
4. Claude API called with system prompt from `src/lib/prompts.ts`
5. Response parsed as JSON and displayed via `ResultDisplay` component

### Key Files
- `src/lib/prompts.ts` - System prompt defining Claude's video encoding expertise and JSON response format
- `src/lib/claude.ts` - Prompt builder and client-side API call wrapper
- `src/lib/types.ts` - All TypeScript types (ContentType, Platform, AnalyzeRequest/Response, etc.)
- `src/lib/platforms.ts` - Platform constraints (resolution, bitrate, CRF recommendations per target)
- `src/app/api/analyze/route.ts` - API route that calls Claude with Anthropic SDK

### API Key Handling
- Server-side only: `ANTHROPIC_API_KEY` env var (required)
- `useApiKey` hook checks if server has API key configured
- No client-side key storage - secure for shared deployments

### UI Components
- Radix UI primitives in `src/components/ui/`
- Main components: `FFprobeForm`, `ResultDisplay`, `ApiKeyStatus`, `ThemeToggle`
- Styling: Tailwind CSS v4 with `@/*` path alias to `./src/*`

### API Features
- Request validation with TypeScript guards
- Rate limiting (10 req/min per IP)
- Response caching (30-min TTL)
- 30-second timeout for Claude API calls

## Output Strategies

The app supports two output strategies:
- **multi-format**: Generates AV1/VP9 (primary) + H.264 (fallback) with HTML5 video snippet
- **single**: Generates one optimized command with the specified codec

Claude's response must match the `AnalyzeResponse` interface, including `multiFormat` object when multi-format is requested.
