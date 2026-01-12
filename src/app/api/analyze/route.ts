import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from '@/lib/prompts';
import { buildUserPrompt } from '@/lib/claude';
import type { AnalyzeRequest, AnalyzeResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY || request.headers.get('x-api-key');

    if (!apiKey) {
      return NextResponse.json(
        { error: 'No API key provided. Set ANTHROPIC_API_KEY environment variable or provide x-api-key header.' },
        { status: 401 }
      );
    }

    const body: AnalyzeRequest = await request.json();

    if (!body.ffprobeData || !body.ffprobeData.streams) {
      return NextResponse.json(
        { error: 'Invalid ffprobe data: missing streams array' },
        { status: 400 }
      );
    }

    if (!body.ffprobeData.format) {
      return NextResponse.json(
        { error: 'Invalid ffprobe data: missing format object' },
        { status: 400 }
      );
    }

    const videoStream = body.ffprobeData.streams.find(s => s.codec_type === 'video');
    if (!videoStream) {
      return NextResponse.json(
        { error: 'Invalid ffprobe data: no video stream found' },
        { status: 400 }
      );
    }

    const client = new Anthropic({ apiKey });

    const userPrompt = buildUserPrompt(body);

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: userPrompt }
      ]
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    let jsonText = content.text.trim();

    const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonText = jsonMatch[1].trim();
    }

    let result: AnalyzeResponse;
    try {
      result = JSON.parse(jsonText);
    } catch {
      console.error('Failed to parse Claude response:', content.text);
      return NextResponse.json(
        { error: 'Failed to parse AI response', details: 'The AI response was not valid JSON' },
        { status: 500 }
      );
    }

    if (!result.command || !result.commandParts || !result.inputAnalysis) {
      return NextResponse.json(
        { error: 'Invalid AI response', details: 'Missing required fields in response' },
        { status: 500 }
      );
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Analysis error:', error);

    if (error instanceof Anthropic.AuthenticationError) {
      return NextResponse.json(
        { error: 'Invalid API key', details: 'The provided Anthropic API key is invalid' },
        { status: 401 }
      );
    }

    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        { error: 'Rate limit exceeded', details: 'Too many requests. Please wait and try again.' },
        { status: 429 }
      );
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Analysis failed', details: message },
      { status: 500 }
    );
  }
}

export async function GET() {
  const hasServerKey = !!process.env.ANTHROPIC_API_KEY;

  return NextResponse.json({
    status: 'ok',
    hasServerKey,
    message: hasServerKey
      ? 'Server API key is configured'
      : 'No server API key - client must provide one'
  });
}
