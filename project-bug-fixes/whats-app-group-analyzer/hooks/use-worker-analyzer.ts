import { useCallback, useRef, useState } from "react";
import type { ChatMessage, AnalysisResult } from "@/lib/whatsapp-parser";

interface WorkerRequest {
  type: "parse" | "analyze" | "parse-and-analyze";
  id: string;
  resolve: (value: any) => void;
  reject: (error: Error) => void;
}

export function useWorkerAnalyzer() {
  const workerRef = useRef<Worker | null>(null);
  const requestsRef = useRef<Map<string, WorkerRequest>>(new Map());
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Initialize worker on first use
  const initializeWorker = useCallback(() => {
    if (typeof window === "undefined" || workerRef.current) return;

    try {
      // Create worker from the analyzer.worker.ts file
      const worker = new Worker(new URL("@/lib/analyzer.worker.ts", import.meta.url));

      worker.onmessage = (event) => {
        const { type, id, payload, error, progress } = event.data;

        const request = requestsRef.current.get(id);
        if (!request) return;

        if (type === "progress") {
          setProgress(progress || 0);
        } else if (type === "complete") {
          setProgress(100);
          request.resolve(payload);
          requestsRef.current.delete(id);
        } else if (type === "error") {
          const err = new Error(error || "Worker processing failed");
          setError(err.message);
          request.reject(err);
          requestsRef.current.delete(id);
        }
      };

      worker.onerror = (err) => {
        setError(`Worker error: ${err.message}`);
        requestsRef.current.forEach((req) => {
          req.reject(new Error(err.message));
        });
        requestsRef.current.clear();
      };

      workerRef.current = worker;
    } catch (err) {
      console.warn("Worker initialization failed, falling back to main thread:", err);
      // Fallback: use main thread processing
    }
  }, []);

  const parseChat = useCallback(
    (content: string): Promise<ChatMessage[]> => {
      return new Promise((resolve, reject) => {
        initializeWorker();

        if (!workerRef.current) {
          // Fallback to main thread
          try {
            const { parseWhatsAppChat } = require("@/lib/whatsapp-parser");
            resolve(parseWhatsAppChat(content));
          } catch (err) {
            reject(err);
          }
          return;
        }

        const id = `parse-${Date.now()}-${Math.random()}`;
        requestsRef.current.set(id, { type: "parse", id, resolve, reject });
        setProgress(0);
        setError(null);

        workerRef.current.postMessage({
          type: "parse",
          id,
          payload: { content },
        });
      });
    },
    [initializeWorker]
  );

  const analyzeChat = useCallback(
    (messages: ChatMessage[]): Promise<AnalysisResult> => {
      return new Promise((resolve, reject) => {
        initializeWorker();

        if (!workerRef.current) {
          // Fallback to main thread
          try {
            const { analyzeChat: analyzeChatMain } = require("@/lib/chat-analyzer");
            resolve(analyzeChatMain(messages));
          } catch (err) {
            reject(err);
          }
          return;
        }

        const id = `analyze-${Date.now()}-${Math.random()}`;
        requestsRef.current.set(id, { type: "analyze", id, resolve, reject });
        setProgress(0);
        setError(null);

        workerRef.current.postMessage({
          type: "analyze",
          id,
          payload: { messages },
        });
      });
    },
    [initializeWorker]
  );

  const parseAndAnalyze = useCallback(
    (content: string): Promise<{ messages: ChatMessage[]; result: AnalysisResult }> => {
      return new Promise((resolve, reject) => {
        initializeWorker();

        if (!workerRef.current) {
          // Fallback to main thread
          try {
            const { parseWhatsAppChat } = require("@/lib/whatsapp-parser");
            const { analyzeChat: analyzeChatMain } = require("@/lib/chat-analyzer");
            const messages = parseWhatsAppChat(content);
            const result = analyzeChatMain(messages);
            resolve({ messages, result });
          } catch (err) {
            reject(err);
          }
          return;
        }

        const id = `parse-analyze-${Date.now()}-${Math.random()}`;
        requestsRef.current.set(id, { type: "parse-and-analyze", id, resolve, reject });
        setProgress(0);
        setError(null);

        workerRef.current.postMessage({
          type: "parse-and-analyze",
          id,
          payload: { content },
        });
      });
    },
    [initializeWorker]
  );

  const terminate = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    requestsRef.current.clear();
  }, []);

  return {
    parseChat,
    analyzeChat,
    parseAndAnalyze,
    progress,
    error,
    terminate,
  };
}
