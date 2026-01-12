"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Copy, Check, Download, AlertTriangle, Info, ChevronDown, ChevronUp, Code2, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { AnalyzeResponse, FormatOutput } from "@/lib/types";

interface ResultDisplayProps {
  result: AnalyzeResponse;
}

export function ResultDisplay({ result }: ResultDisplayProps) {
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);
  const [expandedExplanations, setExpandedExplanations] = useState(false);
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount to prevent memory leak
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const copyToClipboard = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCommand(id);
      // Clear any existing timeout
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => setCopiedCommand(null), 2000);
    } catch {
      // Clipboard API not available or permission denied
      console.warn("Failed to copy to clipboard");
    }
  }, []);

  const downloadScript = (command: string, type: "sh" | "bat") => {
    const content = type === "sh" ? `#!/bin/bash\n\n${command}\n` : `@echo off\n\n${command}\n`;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ffmpeg-convert.${type}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadMultiFormatScript = (primary: string, fallback: string, type: "sh" | "bat") => {
    const content =
      type === "sh"
        ? `#!/bin/bash\n\n# Generate modern format (AV1/VP9) for modern browsers\n${primary}\n\n# Generate H.264 fallback for maximum compatibility\n${fallback}\n\necho "Done! Use both files with HTML5 video for progressive enhancement."\n`
        : `@echo off\n\nREM Generate modern format (AV1/VP9) for modern browsers\n${primary}\n\nREM Generate H.264 fallback for maximum compatibility\n${fallback}\n\necho Done! Use both files with HTML5 video for progressive enhancement.\n`;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ffmpeg-web-optimize.${type}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Warnings */}
      {result.warnings && result.warnings.length > 0 && (
        <Alert variant="warning">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Warnings</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 mt-2">
              {result.warnings.map((warning, i) => (
                <li key={i}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Input Analysis */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Input Analysis</CardTitle>
            <Badge variant="secondary">{result.inputAnalysis.detectedContentType}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Video Info */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">Video</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Codec</span>
                  <span className="font-medium flex items-center gap-2">
                    {result.inputAnalysis.video.codec}
                    <Badge
                      variant={result.inputAnalysis.video.isWebCompatible ? "success" : "warning"}
                      className="text-xs"
                    >
                      {result.inputAnalysis.video.isWebCompatible ? "Web compatible" : "Needs re-encode"}
                    </Badge>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Resolution</span>
                  <span className="font-medium">{result.inputAnalysis.video.resolution}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Frame Rate</span>
                  <span className="font-medium">{result.inputAnalysis.video.fps} fps</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bitrate</span>
                  <span className="font-medium">{result.inputAnalysis.video.bitrate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pixel Format</span>
                  <span className="font-medium">{result.inputAnalysis.video.pixelFormat}</span>
                </div>
              </div>
            </div>

            {/* Audio Info */}
            {result.inputAnalysis.audio && (
              <div className="space-y-3">
                <h4 className="font-medium text-sm text-muted-foreground">Audio</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Codec</span>
                    <span className="font-medium flex items-center gap-2">
                      {result.inputAnalysis.audio.codec}
                      <Badge
                        variant={result.inputAnalysis.audio.isWebCompatible ? "success" : "warning"}
                        className="text-xs"
                      >
                        {result.inputAnalysis.audio.isWebCompatible ? "Web compatible" : "Needs re-encode"}
                      </Badge>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Channels</span>
                    <span className="font-medium">{result.inputAnalysis.audio.channelLayout}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sample Rate</span>
                    <span className="font-medium">{result.inputAnalysis.audio.sampleRate} Hz</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bitrate</span>
                    <span className="font-medium">{result.inputAnalysis.audio.bitrate}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          {/* File Info */}
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Container</span>
              <p className="font-medium">{result.inputAnalysis.container}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Duration</span>
              <p className="font-medium">{result.inputAnalysis.duration}</p>
            </div>
            <div>
              <span className="text-muted-foreground">File Size</span>
              <p className="font-medium">{result.inputAnalysis.fileSize}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Multi-Format Output (Progressive Enhancement) */}
      {result.multiFormat && (
        <Card className="border-primary/50">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Multi-Format Output</CardTitle>
            </div>
            <CardDescription>
              Progressive enhancement with modern codec + H.264 fallback for 100% browser coverage
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Primary Format */}
            {result.multiFormat.primary && (
              <FormatBlock
                title="Primary (Modern Browsers)"
                format={result.multiFormat.primary}
                onCopy={() => copyToClipboard(result.multiFormat?.primary.command ?? "", "primary")}
                copied={copiedCommand === "primary"}
                variant="primary"
              />
            )}

            {/* Fallback Format */}
            {result.multiFormat.fallback && (
              <FormatBlock
                title="Fallback (Maximum Compatibility)"
                format={result.multiFormat.fallback}
                onCopy={() => copyToClipboard(result.multiFormat?.fallback.command ?? "", "fallback")}
                copied={copiedCommand === "fallback"}
                variant="fallback"
              />
            )}

            {/* Download Both Scripts */}
            {result.multiFormat.primary && result.multiFormat.fallback && (
              <div className="flex gap-2 pt-2">
                <Button
                  variant="default"
                  size="sm"
                  aria-label="Download both commands as shell script"
                  onClick={() =>
                    downloadMultiFormatScript(
                      result.multiFormat?.primary.command ?? "",
                      result.multiFormat?.fallback.command ?? "",
                      "sh",
                    )
                  }
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download Both (.sh)
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  aria-label="Download both commands as batch file"
                  onClick={() =>
                    downloadMultiFormatScript(
                      result.multiFormat?.primary.command ?? "",
                      result.multiFormat?.fallback.command ?? "",
                      "bat",
                    )
                  }
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download Both (.bat)
                </Button>
              </div>
            )}

            {/* HTML Snippet */}
            {result.multiFormat?.htmlSnippet && (
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-muted-foreground" />
                  <h4 className="font-medium text-sm">HTML5 Video Snippet</h4>
                </div>
                <div className="relative">
                  <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre">
                    {result.multiFormat.htmlSnippet}
                  </pre>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(result.multiFormat?.htmlSnippet ?? "", "html")}
                    aria-label={copiedCommand === "html" ? "Copied" : "Copy HTML snippet"}
                  >
                    {copiedCommand === "html" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Browsers will automatically use the first compatible source. Modern browsers get smaller AV1/VP9,
                  older browsers get H.264. Replace filenames with your actual output files.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Single Format Command Variants */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{result.multiFormat ? "Alternative Variants" : "Generated Command"}</CardTitle>
          <CardDescription>
            {result.multiFormat
              ? "Single-format alternatives if you prefer not to use multi-format"
              : "Choose the variant that best fits your needs"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="recommended">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="recommended">Recommended</TabsTrigger>
              {result.variants?.map((variant, i) => (
                <TabsTrigger key={i} value={variant.name.toLowerCase()}>
                  {variant.name}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="recommended" className="mt-4">
              <CommandBlock
                command={result.command}
                commandParts={result.commandParts}
                onCopy={() => copyToClipboard(result.command, "recommended")}
                onDownloadSh={() => downloadScript(result.command, "sh")}
                onDownloadBat={() => downloadScript(result.command, "bat")}
                copied={copiedCommand === "recommended"}
                expanded={expandedExplanations}
                onToggleExpand={() => setExpandedExplanations(!expandedExplanations)}
              />
            </TabsContent>

            {result.variants?.map((variant, i) => (
              <TabsContent key={i} value={variant.name.toLowerCase()} className="mt-4">
                <p className="text-sm text-muted-foreground mb-3">{variant.description}</p>
                <CommandBlock
                  command={variant.command}
                  commandParts={variant.commandParts}
                  onCopy={() => copyToClipboard(variant.command, variant.name)}
                  onDownloadSh={() => downloadScript(variant.command, "sh")}
                  onDownloadBat={() => downloadScript(variant.command, "bat")}
                  copied={copiedCommand === variant.name}
                  expanded={expandedExplanations}
                  onToggleExpand={() => setExpandedExplanations(!expandedExplanations)}
                />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Output Estimate */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Output Estimate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold">{result.outputEstimate.estimatedSize}</p>
              <p className="text-sm text-muted-foreground">Estimated Size</p>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold capitalize">{result.outputEstimate.qualityExpectation}</p>
              <p className="text-sm text-muted-foreground">Quality</p>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold">{result.outputEstimate.compressionRatio}</p>
              <p className="text-sm text-muted-foreground">Compression</p>
            </div>
          </div>

          {result.multiFormat && (
            <div className="mt-4 p-4 bg-primary/5 rounded-lg">
              <h4 className="font-medium text-sm mb-3">Multi-Format Size Comparison</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{result.multiFormat.primary.codec}</span>
                  <span className="font-medium">{result.multiFormat.primary.estimatedSize}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{result.multiFormat.fallback.codec}</span>
                  <span className="font-medium">{result.multiFormat.fallback.estimatedSize}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface FormatBlockProps {
  title: string;
  format: FormatOutput;
  onCopy: () => void;
  copied: boolean;
  variant: "primary" | "fallback";
}

function FormatBlock({ title, format, onCopy, copied, variant }: FormatBlockProps) {
  // Format for display only - copy button uses original unformatted command
  const formattedCommand = format.command.replace(/ -/g, " \\\n  -").replace(/\\\n  -i/, " -i");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-medium text-sm">{title}</h4>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={variant === "primary" ? "default" : "secondary"}>{format.codec}</Badge>
            <span className="text-xs text-muted-foreground">{format.browserSupport}</span>
          </div>
        </div>
        <div className="text-right">
          <p className="font-medium">{format.estimatedSize}</p>
          <p className="text-xs text-muted-foreground">.{format.container}</p>
        </div>
      </div>
      <div className="relative">
        <ScrollArea className="h-auto max-h-[200px]">
          <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap break-all">
            {formattedCommand}
          </pre>
        </ScrollArea>
        <Button
          variant="secondary"
          size="sm"
          className="absolute top-2 right-2"
          onClick={onCopy}
          aria-label={copied ? "Copied" : "Copy command"}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

interface CommandBlockProps {
  command: string;
  commandParts: { flag: string; explanation: string }[];
  onCopy: () => void;
  onDownloadSh: () => void;
  onDownloadBat: () => void;
  copied: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
}

function CommandBlock({
  command,
  commandParts,
  onCopy,
  onDownloadSh,
  onDownloadBat,
  copied,
  expanded,
  onToggleExpand,
}: CommandBlockProps) {
  // Format for display only - copy button uses original unformatted command
  const formattedCommand = command.replace(/ -/g, " \\\n  -").replace(/\\\n  -i/, " -i");

  return (
    <div className="space-y-4">
      <div className="relative">
        <ScrollArea className="h-auto max-h-[300px]">
          <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap break-all">
            {formattedCommand}
          </pre>
        </ScrollArea>
        <div className="absolute top-2 right-2 flex gap-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={onCopy}
            aria-label={copied ? "Copied" : "Copy command"}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onDownloadSh} aria-label="Download as shell script">
          <Download className="h-4 w-4 mr-1" />
          .sh
        </Button>
        <Button variant="outline" size="sm" onClick={onDownloadBat} aria-label="Download as batch file">
          <Download className="h-4 w-4 mr-1" />
          .bat
        </Button>
      </div>

      {/* Explanations */}
      {commandParts && commandParts.length > 0 && (
        <div>
          <Button variant="ghost" size="sm" onClick={onToggleExpand} className="w-full justify-between">
            <span className="flex items-center gap-2">
              <Info className="h-4 w-4" />
              Flag Explanations
            </span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>

          {expanded && (
            <div className="mt-2 space-y-2">
              {commandParts.map((part, i) => (
                <div key={i} className="p-3 bg-muted/50 rounded-lg">
                  <code className="text-sm font-mono font-semibold text-primary">{part.flag}</code>
                  <p className="text-sm text-muted-foreground mt-1">{part.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
