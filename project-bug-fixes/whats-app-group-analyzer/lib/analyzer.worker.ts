// This is a Web Worker that runs off the main thread
// It handles heavy parsing and analysis tasks to keep the UI responsive

import { parseWhatsAppChat } from "./whatsapp-parser";
import { analyzeChat } from "./chat-analyzer";

// Message types for communication with main thread
interface WorkerMessage {
  type: "parse" | "analyze" | "parse-and-analyze";
  payload: {
    content?: string;
    messages?: any[];
  };
  id: string;
}

interface WorkerResponse {
  type: "progress" | "complete" | "error";
  id: string;
  payload?: any;
  error?: string;
  progress?: number;
}

// Listen for messages from main thread
self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const { type, payload, id } = event.data;

  try {
    switch (type) {
      case "parse":
        if (!payload.content) throw new Error("No content provided for parsing");
        
        // Send progress update
        sendMessage({
          type: "progress",
          id,
          progress: 10,
        });

        const messages = parseWhatsAppChat(payload.content);
        
        sendMessage({
          type: "progress",
          id,
          progress: 50,
        });

        sendMessage({
          type: "complete",
          id,
          payload: { messages },
        });
        break;

      case "analyze":
        if (!payload.messages) throw new Error("No messages provided for analysis");

        sendMessage({
          type: "progress",
          id,
          progress: 10,
        });

        const result = analyzeChat(payload.messages);

        sendMessage({
          type: "progress",
          id,
          progress: 90,
        });

        sendMessage({
          type: "complete",
          id,
          payload: { result },
        });
        break;

      case "parse-and-analyze":
        if (!payload.content) throw new Error("No content provided");

        sendMessage({
          type: "progress",
          id,
          progress: 5,
        });

        const parsedMessages = parseWhatsAppChat(payload.content);

        sendMessage({
          type: "progress",
          id,
          progress: 50,
        });

        const analysisResult = analyzeChat(parsedMessages);

        sendMessage({
          type: "progress",
          id,
          progress: 95,
        });

        sendMessage({
          type: "complete",
          id,
          payload: { messages: parsedMessages, result: analysisResult },
        });
        break;

      default:
        throw new Error(`Unknown message type: ${type}`);
    }
  } catch (error) {
    sendMessage({
      type: "error",
      id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

function sendMessage(message: WorkerResponse) {
  self.postMessage(message);
}
