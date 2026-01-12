"use client";

import { useState, useCallback, useEffect } from "react";
import { Clipboard, Check, X, Loader2, Sparkles, Globe, Layers } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { parseFFprobeJSON, EXAMPLE_FFPROBE_OUTPUT } from "@/lib/ffprobe-parser";
import type {
  ContentType,
  Platform,
  AnalyzeOptions,
  Priority,
  HardwareAccel,
  OutputCodec,
  OutputStrategy,
  AnalyzeRequest,
  FFprobeOutput,
} from "@/lib/types";
import {
  CONTENT_TYPE_OPTIONS,
  PLATFORM_OPTIONS,
  HARDWARE_ACCEL_OPTIONS,
  OUTPUT_CODEC_OPTIONS,
  DEFAULT_OPTIONS,
} from "@/lib/types";

interface FFprobeFormProps {
  onSubmit: (request: AnalyzeRequest) => void;
  isLoading: boolean;
  isReady: boolean;
}

export function FFprobeForm({ onSubmit, isLoading, isReady }: FFprobeFormProps) {
  const [jsonInput, setJsonInput] = useState("");
  const [contentType, setContentType] = useState<ContentType>("auto");
  const [platform, setPlatform] = useState<Platform>("web-balanced");
  const [options, setOptions] = useState<AnalyzeOptions>(DEFAULT_OPTIONS);

  const parsed = parseFFprobeJSON(jsonInput);

  const handlePaste = useCallback(async () => {
    // Check if clipboard API is available
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      toast.error("Clipboard not available", {
        description: "Your browser doesn't support clipboard access. Please paste manually with Ctrl+V / Cmd+V.",
      });
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setJsonInput(text);
      } else {
        toast.error("Clipboard empty", {
          description: "No text found in clipboard. Copy your ffprobe output first.",
        });
      }
    } catch (error) {
      // Handle permission denied or other errors
      const message = error instanceof Error && error.name === "NotAllowedError"
        ? "Clipboard access denied. Please paste manually with Ctrl+V / Cmd+V."
        : "Failed to read clipboard. Please paste manually.";
      toast.error("Paste failed", { description: message });
    }
  }, []);

  const handleLoadExample = useCallback((example: keyof typeof EXAMPLE_FFPROBE_OUTPUT) => {
    setJsonInput(EXAMPLE_FFPROBE_OUTPUT[example]);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!parsed.isValid || !isReady || isLoading) return;

    const ffprobeData: FFprobeOutput = JSON.parse(jsonInput);

    onSubmit({
      ffprobeData,
      contentType,
      targetPlatform: platform,
      options,
    });
  }, [parsed.isValid, isReady, isLoading, jsonInput, contentType, platform, options, onSubmit]);

  // Keyboard shortcut: Cmd/Ctrl + Enter to submit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSubmit]);

  const updateOption = <K extends keyof AnalyzeOptions>(key: K, value: AnalyzeOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* FFprobe JSON Input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="ffprobe-json">FFprobe JSON Output</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePaste}>
              <Clipboard className="h-4 w-4 mr-1" />
              Paste
            </Button>
            <Select onValueChange={(v) => handleLoadExample(v as keyof typeof EXAMPLE_FFPROBE_OUTPUT)}>
              <SelectTrigger className="w-[140px] h-8">
                <SelectValue placeholder="Load example" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard 1080p</SelectItem>
                <SelectItem value="prores4k">4K ProRes</SelectItem>
                <SelectItem value="screenRecording">Screen Recording</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Textarea
          id="ffprobe-json"
          placeholder={`Paste your ffprobe output here...\n\nRun: ffprobe -show_format -show_streams -print_format json <video>`}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="font-mono text-sm min-h-[200px]"
          aria-invalid={jsonInput && !parsed.isValid ? "true" : undefined}
          aria-describedby={jsonInput && !parsed.isValid ? "json-error" : undefined}
        />

        {/* Validation Status */}
        {jsonInput && (
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            {parsed.isValid ? (
              <>
                <Check className="h-4 w-4 text-green-500" aria-hidden="true" />
                <span className="text-sm text-green-600 dark:text-green-400">Valid JSON</span>
              </>
            ) : (
              <>
                <X className="h-4 w-4 text-red-500" aria-hidden="true" />
                <span id="json-error" className="text-sm text-red-600 dark:text-red-400">{parsed.error}</span>
              </>
            )}
          </div>
        )}

        {/* Parsed Summary */}
        {parsed.isValid && parsed.summary && (
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Resolution:</span>{" "}
                  <span className="font-medium">{parsed.summary.resolution}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Codec:</span>{" "}
                  <span className="font-medium">{parsed.summary.codec}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">FPS:</span>{" "}
                  <span className="font-medium">{parsed.summary.fps}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Bitrate:</span>{" "}
                  <span className="font-medium">{parsed.summary.bitrate}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Duration:</span>{" "}
                  <span className="font-medium">{parsed.summary.duration}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Size:</span>{" "}
                  <span className="font-medium">{parsed.summary.fileSize}</span>
                </div>
                {parsed.summary.audioCodec && (
                  <div>
                    <span className="text-muted-foreground">Audio:</span>{" "}
                    <span className="font-medium">
                      {parsed.summary.audioCodec} {parsed.summary.audioChannels}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Content Type */}
      <div className="space-y-2">
        <Label>Content Type</Label>
        <Select value={contentType} onValueChange={(v) => setContentType(v as ContentType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONTENT_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex flex-col">
                  <span>{option.label}</span>
                  <span className="text-xs text-muted-foreground">{option.description}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Web Optimization Target */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Globe className="h-4 w-4" />
          Web Optimization Target
        </Label>
        <Select value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PLATFORM_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex flex-col">
                  <span>{option.label}</span>
                  <span className="text-xs text-muted-foreground">{option.description}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Output Strategy */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <Layers className="h-4 w-4" />
          Output Strategy
        </Label>
        <RadioGroup
          value={options.outputStrategy}
          onValueChange={(v) => updateOption("outputStrategy", v as OutputStrategy)}
          className="grid gap-3"
        >
          <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
            <RadioGroupItem value="multi-format" id="multi-format" className="mt-0.5" />
            <div className="flex-1">
              <Label htmlFor="multi-format" className="font-medium cursor-pointer">
                Multi-format (Recommended)
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Generate AV1/VP9 for modern browsers + H.264 fallback. 30-50% smaller files with progressive
                enhancement.
              </p>
            </div>
          </div>
          <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
            <RadioGroupItem value="single" id="single" className="mt-0.5" />
            <div className="flex-1">
              <Label htmlFor="single" className="font-medium cursor-pointer">
                Single format
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Generate one optimized file. Choose codec in advanced options.
              </p>
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* HTML Snippet Option */}
      {options.outputStrategy === "multi-format" && (
        <div className="flex items-center space-x-2 p-3 bg-muted/30 rounded-lg">
          <Checkbox
            id="html-snippet"
            checked={options.generateHtmlSnippet}
            onCheckedChange={(checked) => updateOption("generateHtmlSnippet", !!checked)}
          />
          <div className="flex-1">
            <Label htmlFor="html-snippet" className="font-normal cursor-pointer">
              Generate HTML5 video snippet
            </Label>
            <p className="text-xs text-muted-foreground">
              Get ready-to-use {"<video>"} code with proper source fallbacks
            </p>
          </div>
        </div>
      )}

      {/* Advanced Options */}
      <Accordion type="single" collapsible>
        <AccordionItem value="advanced" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <span className="text-sm font-medium">Advanced Options</span>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pb-4">
            {/* Quality Priority */}
            <div className="space-y-3">
              <Label>Quality Priority</Label>
              <RadioGroup
                value={options.priority}
                onValueChange={(v) => updateOption("priority", v as Priority)}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="balanced" id="balanced" />
                  <Label htmlFor="balanced" className="font-normal cursor-pointer">
                    Balanced
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="quality" id="quality" />
                  <Label htmlFor="quality" className="font-normal cursor-pointer">
                    Prioritize quality
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="size" id="size" />
                  <Label htmlFor="size" className="font-normal cursor-pointer">
                    Prioritize size
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Audio Options */}
            <div className="space-y-3">
              <Label>Audio Options</Label>
              <p className="text-xs text-muted-foreground">
                Default: Audio will be re-encoded to AAC (128kbps) or Opus (96kbps) for web compatibility.
              </p>
              <div className="space-y-3">
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="keep-audio"
                    checked={options.keepOriginalAudio}
                    onCheckedChange={(checked) => {
                      updateOption("keepOriginalAudio", !!checked);
                      if (checked) updateOption("removeAudio", false);
                    }}
                    disabled={options.removeAudio}
                    className="mt-0.5"
                  />
                  <div>
                    <Label htmlFor="keep-audio" className="font-normal cursor-pointer">
                      Keep original audio (copy without re-encoding)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Preserves original quality. Only works if source audio is already web-compatible (AAC, MP3, Opus).
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="remove-audio"
                    checked={options.removeAudio}
                    onCheckedChange={(checked) => {
                      updateOption("removeAudio", !!checked);
                      if (checked) updateOption("keepOriginalAudio", false);
                    }}
                    disabled={options.keepOriginalAudio}
                    className="mt-0.5"
                  />
                  <div>
                    <Label htmlFor="remove-audio" className="font-normal cursor-pointer text-amber-600 dark:text-amber-400">
                      Remove audio entirely
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      ⚠️ Permanently removes all audio tracks. Ideal for background/hero videos with autoplay.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Encoding Options */}
            <div className="space-y-3">
              <Label>Encoding Options</Label>
              <div className="space-y-3">
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="two-pass"
                    checked={options.twoPass}
                    onCheckedChange={(checked) => updateOption("twoPass", !!checked)}
                    className="mt-0.5"
                  />
                  <div>
                    <Label htmlFor="two-pass" className="font-normal cursor-pointer">
                      Two-pass encoding
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      ~2x slower but 10-15% better compression. Recommended for final delivery when encoding time isn&apos;t critical.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="max-compat"
                    checked={options.maxCompatibility}
                    onCheckedChange={(checked) => updateOption("maxCompatibility", !!checked)}
                    className="mt-0.5"
                  />
                  <div>
                    <Label htmlFor="max-compat" className="font-normal cursor-pointer">
                      Maximum compatibility mode
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Uses H.264 Baseline profile for older devices (smart TVs, legacy phones). Disables multi-format output.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hardware Acceleration */}
            <div className="space-y-2">
              <Label>Hardware Acceleration</Label>
              <Select
                value={options.hardwareAccel}
                onValueChange={(v) => updateOption("hardwareAccel", v as HardwareAccel)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HARDWARE_ACCEL_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                GPU encoding is 5-10x faster but may have slightly lower quality. Requires compatible hardware.
              </p>
            </div>

            {/* Output Codec (only for single format) */}
            {options.outputStrategy === "single" && (
              <div className="space-y-2">
                <Label>Output Codec</Label>
                <Select
                  value={options.outputCodec}
                  onValueChange={(v) => updateOption("outputCodec", v as OutputCodec)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OUTPUT_CODEC_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  AV1 offers best compression but slower encoding. H.264 for maximum compatibility.
                </p>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Submit Button */}
      <div className="space-y-2">
        <Button onClick={handleSubmit} disabled={!parsed.isValid || !isReady || isLoading} className="w-full" size="lg">
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Optimizing for Web...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Web-Optimized Commands
            </>
          )}
        </Button>
        {!isLoading && parsed.isValid && isReady && (
          <p className="text-xs text-center text-muted-foreground">
            Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">⌘</kbd>+<kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Enter</kbd> to generate
          </p>
        )}
      </div>

      {!isReady && (
        <p className="text-sm text-center text-muted-foreground">Please configure your API key above to continue</p>
      )}
    </div>
  );
}
