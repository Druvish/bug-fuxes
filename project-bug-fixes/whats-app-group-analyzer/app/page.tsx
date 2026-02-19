"use client";

import { useState, useCallback, useEffect } from "react";
import {
  MessageSquareText,
  BarChart3,
  Shield,
  Heart,
  Zap,
  Activity,
  AlertCircle,
} from "lucide-react";
import { FileUpload } from "@/components/file-upload";
import { AnalysisDashboard } from "@/components/analysis-dashboard";
import { useWorkerAnalyzer } from "@/hooks/use-worker-analyzer";
import type { AnalysisResult, ChatMessage } from "@/lib/whatsapp-parser";

const FEATURES = [
  {
    icon: BarChart3,
    title: "Activity Insights",
    description: "Track message frequency, peak hours, and daily patterns across your group.",
  },
  {
    icon: Heart,
    title: "Emotion Analysis",
    description: "Understand the emotional tone with joy, anger, sadness, and love detection.",
  },
  {
    icon: Shield,
    title: "Toxicity Detection",
    description: "Identify harmful content and toxic behavior patterns per member.",
  },
  {
    icon: Zap,
    title: "Spam Scanning",
    description: "Detect spam messages, forwarded content, and suspicious link sharing.",
  },
  {
    icon: Activity,
    title: "Health Score",
    description: "Get a comprehensive group health score based on all key metrics combined.",
  },
  {
    icon: MessageSquareText,
    title: "Member Stats",
    description: "Detailed per-member breakdown of messages, words, media, and engagement.",
  },
];

export default function HomePage() {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { parseAndAnalyze, progress, error: workerError, terminate } = useWorkerAnalyzer();

  // Cleanup worker on unmount
  useEffect(() => {
    return () => {
      terminate();
    };
  }, [terminate]);

  const handleFileLoaded = useCallback(
    async (content: string, name: string) => {
      setIsLoading(true);
      setFileName(name);
      setError(null);

      try {
        const { result, messages: parsedMessages } = await parseAndAnalyze(content);
        
        if (!result || !parsedMessages || parsedMessages.length === 0) {
          setError("Failed to parse chat file. Please check the format and try again.");
          setAnalysisResult(null);
          setMessages([]);
        } else {
          setAnalysisResult(result);
          setMessages(parsedMessages);
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "An error occurred during analysis";
        setError(errorMsg);
        setAnalysisResult(null);
      } finally {
        setIsLoading(false);
      }
    },
    [parseAndAnalyze]
  );

  const handleReset = useCallback(() => {
    setAnalysisResult(null);
    setMessages([]);
    setFileName("");
    setError(null);
  }, []);

  if (analysisResult) {
    return (
      <AnalysisDashboard
        result={analysisResult}
        fileName={fileName}
        messages={messages}
        onReset={handleReset}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">
              WhatsApp Analyzer
            </span>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            v1.0
          </span>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-16 pb-12 lg:px-8 lg:pt-24 lg:pb-16">
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            100% private, processed in your browser
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl">
            Analyze Your WhatsApp{" "}
            <span className="text-primary">Group Chats</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base text-muted-foreground text-pretty leading-relaxed lg:text-lg">
            Upload your exported WhatsApp chat and get instant analytics on
            activity patterns, emotion breakdowns, toxicity levels, spam
            detection, and an overall group health score.
          </p>

          {/* Upload */}
          <div className="mt-10 w-full max-w-xl">
            <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />
            
            {/* Progress indicator */}
            {isLoading && (
              <div className="mt-6 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Analyzing your chat...</span>
                  <span className="font-mono text-xs text-primary">{progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Error display */}
            {(error || workerError) && (
              <div className="mt-6 p-4 rounded-lg border border-destructive/50 bg-destructive/10 flex gap-3">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">Error</p>
                  <p className="text-sm text-destructive/80 mt-1">{error || workerError}</p>
                </div>
              </div>
            )}
          </div>

          {/* How to export */}
          <div className="mt-8 rounded-lg border border-border bg-card p-4 max-w-md text-left">
            <p className="text-xs font-medium text-foreground mb-2">
              How to export your WhatsApp chat:
            </p>
            <ol className="text-xs text-muted-foreground flex flex-col gap-1 list-decimal list-inside">
              <li>Open the WhatsApp group chat</li>
              <li>{'Tap the group name > More > Export chat'}</li>
              <li>Choose &ldquo;Without media&rdquo; for faster analysis</li>
              <li>Save as .txt file and upload here</li>
            </ol>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-card/50">
        <div className="mx-auto max-w-5xl px-4 py-16 lg:px-8">
          <h2 className="text-center text-sm font-medium uppercase tracking-wider text-muted-foreground">
            What You Get
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-4 w-4 text-primary" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-6 lg:px-8">
          <p className="text-center text-xs text-muted-foreground">
            Your data never leaves your browser. All analysis is performed
            locally for complete privacy.
          </p>
        </div>
      </footer>
    </div>
  );
}
