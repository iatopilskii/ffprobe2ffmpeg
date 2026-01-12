"use client";

import { useState } from "react";
import { Video, Github, HelpCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { ApiKeyInput } from "@/components/api-key-input";
import { FFprobeForm } from "@/components/ffprobe-form";
import { ResultDisplay } from "@/components/result-display";
import { useApiKey } from "@/hooks/use-api-key";
import { analyzeVideo } from "@/lib/claude";
import type { AnalyzeRequest, AnalyzeResponse } from "@/lib/types";
import { toast } from "sonner";

export default function Home() {
  const { apiKey, isReady } = useApiKey();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const handleSubmit = async (request: AnalyzeRequest) => {
    setIsLoading(true);
    setResult(null);

    try {
      const response = await analyzeVideo(request, apiKey);
      setResult(response);
      toast.success("Analysis complete!");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error("Analysis failed", { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Video className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-bold">FFprobe2FFmpeg</h1>
                <p className="text-sm text-muted-foreground">AI-powered video encoding optimization</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <HelpDialog />
              <Button variant="outline" size="icon" asChild>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                  <Github className="h-4 w-4" />
                  <span className="sr-only">GitHub</span>
                </a>
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Form */}
          <div className="space-y-6">
            {/* API Key Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">API Configuration</CardTitle>
                <CardDescription>Configure your Anthropic API key to use the service</CardDescription>
              </CardHeader>
              <CardContent>
                <ApiKeyInput />
              </CardContent>
            </Card>

            {/* Form Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Video Analysis</CardTitle>
                <CardDescription>Paste your ffprobe JSON output and configure encoding options</CardDescription>
              </CardHeader>
              <CardContent>
                <FFprobeForm onSubmit={handleSubmit} isLoading={isLoading} isReady={isReady} />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Results */}
          <div>
            {result ? (
              <ResultDisplay result={result} />
            ) : (
              <Card className="h-full min-h-100 flex items-center justify-center">
                <CardContent className="text-center text-muted-foreground">
                  <Video className="h-16 w-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-medium">No results yet</p>
                  <p className="text-sm mt-1">Paste ffprobe JSON and click "Generate" to get started</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            FFprobe2FFmpeg - Powered by Claude AI. Your API key is stored locally and never sent to our servers.
          </p>
        </div>
      </footer>
    </div>
  );
}

function HelpDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <HelpCircle className="h-4 w-4" />
          <span className="sr-only">Help</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>How to Use FFprobe2FFmpeg</DialogTitle>
          <DialogDescription>Generate optimized ffmpeg commands from ffprobe output</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <section>
            <h3 className="font-semibold mb-2">1. Get ffprobe Output</h3>
            <p className="text-sm text-muted-foreground mb-2">Run this command on your video file:</p>
            <pre className="bg-muted p-3 rounded-lg text-sm font-mono overflow-x-auto">
              ffprobe -show_format -show_streams -print_format json video.mp4
            </pre>
          </section>

          <Separator />

          <section>
            <h3 className="font-semibold mb-2">2. Paste the JSON Output</h3>
            <p className="text-sm text-muted-foreground">
              Copy the entire JSON output from ffprobe and paste it into the text area. The tool will validate and parse
              the JSON automatically.
            </p>
          </section>

          <Separator />

          <section>
            <h3 className="font-semibold mb-2">3. Configure Options</h3>
            <p className="text-sm text-muted-foreground">
              Select your content type (or let AI auto-detect), target platform, and any advanced options like hardware
              acceleration or two-pass encoding.
            </p>
          </section>

          <Separator />

          <section>
            <h3 className="font-semibold mb-2">4. Generate Command</h3>
            <p className="text-sm text-muted-foreground">
              Click "Generate FFmpeg Command" and the AI will analyze your video and produce an optimized ffmpeg command
              with explanations.
            </p>
          </section>

          <Separator />

          <section>
            <h3 className="font-semibold mb-2">Platform Limits</h3>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>
                <strong>Twitter:</strong> 512MB, 2:20 max
              </p>
              <p>
                <strong>Discord (free):</strong> 8MB
              </p>
              <p>
                <strong>Discord Nitro:</strong> 50MB
              </p>
              <p>
                <strong>Instagram Feed:</strong> 60s, 1080p
              </p>
              <p>
                <strong>Instagram Reels:</strong> 90s, 9:16
              </p>
              <p>
                <strong>TikTok:</strong> 287MB (web), 9:16
              </p>
              <p>
                <strong>WhatsApp:</strong> 16MB
              </p>
              <p>
                <strong>Email:</strong> ~20MB recommended
              </p>
            </div>
          </section>

          <Separator />

          <section>
            <h3 className="font-semibold mb-2">Getting an API Key</h3>
            <p className="text-sm text-muted-foreground">
              You need an Anthropic API key to use this tool. Get one at{" "}
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                console.anthropic.com
              </a>
            </p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
