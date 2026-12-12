import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "20mb" }));

interface ContactInput {
  id: string;
  name: string;
  phone: string;
  relation?: string;
}

interface MemoryInput {
  id: string;
  category: string;
  content: string;
}

interface HistoryInput {
  role: "user" | "assistant";
  text: string;
}

function createGeminiClient(overrideKey?: string) {
  const apiKey = (overrideKey && overrideKey.trim()) || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    elevenLabsServerConfigured: Boolean(process.env.ELEVENLABS_API_KEY),
  });
});

// Real-time Streaming AI Chat (SSE) supporting Bengali and English
app.post("/api/chat/stream", async (req, res) => {
  const {
    message,
    history = [],
    language = "en",
    memories = [],
    customGeminiApiKey,
  } = req.body as {
    message?: string;
    history?: HistoryInput[];
    language?: "en" | "bn";
    memories?: MemoryInput[];
    customGeminiApiKey?: string;
  };

  if (!message || !message.trim()) {
    res.status(400).json({ error: "Message is required." });
    return;
  }

  const ai = createGeminiClient(customGeminiApiKey);
  if (!ai) {
    res.status(401).json({ error: "AI backend key is not configured." });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  try {
    const memoryBlock =
      memories.length > 0
        ? `\nSaved user context:\n${memories.map((m) => `- [${m.category}] ${m.content}`).join("\n")}`
        : "";

    const langDirective =
      language === "bn"
        ? "Primary UI language is Bengali (বাংলা). Respond naturally in clear, helpful Bengali unless the user explicitly writes in English."
        : "Primary UI language is English. If the user writes in Bengali (বাংলা), reply naturally in Bengali.";

    const systemInstruction = `You are AI Yesmin AI ("Your Smart AI Assistant"), a futuristic, helpful, respectful personal AI assistant.
${langDirective}
Provide clear, accurate, well-structured responses. Never fabricate real-world actions you cannot perform.${memoryBlock}`;

    const chatHistory = history.slice(-12).map((h) => ({
      role: h.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: h.text }],
    }));

    const chat = ai.chats.create({
      model: "gemini-4-hydrogen",
      history: chatHistory,
      config: {
        systemInstruction,
      },
    });

    const stream = await chat.sendMessageStream({ message: message.trim() });
    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Streaming error";
    res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
    res.end();
  }
});

// PDF Summarization & Q&A via Gemini Multimodal PDF Support
app.post("/api/pdf/analyze", async (req, res) => {
  try {
    const {
      pdfBase64,
      fileName = "document.pdf",
      question = "Summarize this PDF document clearly with key takeaways.",
      language = "en",
      customGeminiApiKey,
    } = req.body as {
      pdfBase64?: string;
      fileName?: string;
      question?: string;
      language?: "en" | "bn";
      customGeminiApiKey?: string;
    };

    if (!pdfBase64) {
      res.status(400).json({ error: "PDF file data is required." });
      return;
    }

    const ai = createGeminiClient(customGeminiApiKey);
    if (!ai) {
      res.status(401).json({ error: "Gemini API key is not configured." });
      return;
    }

    const cleanBase64 = pdfBase64.replace(/^data:[^;]+;base64,/, "");
    const langHint =
      language === "bn"
        ? "Respond in natural Bengali (বাংলা) unless the prompt requests English."
        : "Respond clearly in English (or Bengali if the user asked in Bengali).";

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: cleanBase64,
            },
          },
          {
            text: `Document: ${fileName}\nTask: ${question}\n${langHint}\nBase your response strictly on the attached PDF content.`,
          },
        ],
      },
    });

    res.json({
      reply: response.text ?? "No analysis returned.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "PDF analysis failed";
    res.status(502).json({ error: msg });
  }
});

// Prompt Enhancer for AI Image Generator
app.post("/api/image/enhance-prompt", async (req, res) => {
  try {
    const { prompt, style = "Cinematic", aspectRatio = "1:1", customGeminiApiKey } = req.body as {
      prompt?: string;
      style?: string;
      aspectRatio?: string;
      customGeminiApiKey?: string;
    };

    if (!prompt?.trim()) {
      res.status(400).json({ error: "Prompt is required." });
      return;
    }

    const ai = createGeminiClient(customGeminiApiKey);
    if (!ai) {
      res.status(401).json({ error: "Gemini API key is not configured." });
      return;
    }

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Rewrite and expand this image generation prompt into a crisp, vivid visual prompt suitable for ${style} style at ${aspectRatio} aspect ratio. Return only the enhanced prompt text (1-2 sentences):\n\n"${prompt.trim()}"`,
    });

    res.json({ enhancedPrompt: (response.text ?? prompt).trim() });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to enhance prompt";
    res.status(502).json({ error: msg });
  }
});

// Honest Image Generation Endpoint (requires billing-enabled image model key)
app.post("/api/image/generate", (_req, res) => {
  res.status(402).json({
    error:
      "Live image synthesis requires a billing-enabled Gemini image API key (gemini-3.1-flash-lite-image) or connected external image provider.",
    requiresPaidKey: true,
  });
});

// Structured Voice Assistant Endpoint
app.post("/api/assistant/respond", async (req, res) => {
  try {
    const {
      message,
      history = [],
      memories = [],
      contacts = [],
      customGeminiApiKey,
      liveCallMode = false,
      pendingConfirmation = null,
      language = "en",
    } = req.body as {
      message?: string;
      history?: HistoryInput[];
      memories?: MemoryInput[];
      contacts?: ContactInput[];
      customGeminiApiKey?: string;
      liveCallMode?: boolean;
      pendingConfirmation?: { actionCategory: string; summary: string } | null;
      language?: "en" | "bn";
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    const ai = createGeminiClient(customGeminiApiKey);
    if (!ai) {
      res.status(401).json({
        error: "Sir, Gemini se response nahi aa raha.",
        detail: "Gemini API key is not configured.",
      });
      return;
    }

    const memoryContext =
      memories.length > 0
        ? memories.map((m) => `- [${m.category}] ${m.content}`).join("\n")
        : "No stored memories yet.";

    const contactsContext =
      contacts.length > 0
        ? contacts
            .map((c) => `- ${c.name}${c.relation ? ` (${c.relation})` : ""}: ${c.phone}`)
            .join("\n")
        : "No contacts available.";

    const recentHistory = history
      .slice(-10)
      .map((h) => `${h.role === "user" ? "User" : "Yesmin"}: ${h.text}`)
      .join("\n");

    const systemInstruction = `You are AI Yesmin AI ("Your Smart AI Assistant"), a futuristic, calm, helpful personal voice assistant.
Preferred UI language: ${language === "bn" ? "Bengali (বাংলা)" : "English"} — match the user's spoken language naturally (English, Bengali, or Hindi/Hinglish).
${liveCallMode ? "Live Call Mode is ACTIVE: keep your spoken reply concise (1-2 short sentences)." : "Keep spoken replies conversational and concise (2-3 sentences)."}

Available User Memories:
${memoryContext}

Available Contacts Directory:
${contactsContext}

${pendingConfirmation ? `Pending Confirmation Context: ${pendingConfirmation.summary} (${pendingConfirmation.actionCategory}).` : ""}

Classify every request into one of: CHAT, OPEN_APP, CALL_CONTACT, SEND_MESSAGE, PLAY_YOUTUBE, CAMERA, IMAGE_ANALYSIS, MEMORY, SETTINGS, SYSTEM_ACTION.`;

    const prompt = `${recentHistory ? `Recent Conversation:\n${recentHistory}\n\n` : ""}Current User Input: ${message}`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            actionCategory: { type: Type.STRING },
            appName: { type: Type.STRING },
            contactName: { type: Type.STRING },
            phoneNumber: { type: Type.STRING },
            messageText: { type: Type.STRING },
            youtubeQuery: { type: Type.STRING },
            requiresConfirmation: { type: Type.BOOLEAN },
            confirmationDecision: { type: Type.STRING },
            memoryFact: { type: Type.STRING },
            memoryCategory: { type: Type.STRING },
          },
          required: ["reply", "actionCategory"],
        },
      },
    });

    const raw = (response.text ?? "{}").trim();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { reply: raw || "Understood.", actionCategory: "CHAT" };
    }

    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown Gemini error";
    res.status(502).json({
      error: "Sir, Gemini se response nahi aa raha.",
      detail: message,
    });
  }
});

app.post("/api/assistant/vision", async (req, res) => {
  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
      prompt = "Describe this image clearly.",
      memories = [],
      customGeminiApiKey,
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      prompt?: string;
      memories?: MemoryInput[];
      customGeminiApiKey?: string;
    };

    if (!imageBase64) {
      res.status(400).json({ error: "Image data is required." });
      return;
    }

    const ai = createGeminiClient(customGeminiApiKey);
    if (!ai) {
      res.status(401).json({ error: "Sir, Gemini se response nahi aa raha." });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
    const memoryHint =
      memories.length > 0
        ? `User context:\n${memories.map((m) => `- ${m.content}`).join("\n")}`
        : "";

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          { inlineData: { mimeType, data: cleanBase64 } },
          { text: `${prompt}\nRespond accurately based only on visible content. ${memoryHint}` },
        ],
      },
    });

    res.json({ reply: response.text ?? "Analysis complete." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Vision error";
    res.status(502).json({ error: "Sir, Gemini se response nahi aa raha.", detail: message });
  }
});

app.post("/api/tts/elevenlabs", async (req, res) => {
  try {
    const { text, voiceId, apiKey } = req.body as {
      text?: string;
      voiceId?: string;
      apiKey?: string;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: "Text is required for TTS." });
      return;
    }

    const resolvedKey = (apiKey && apiKey.trim()) || process.env.ELEVENLABS_API_KEY;
    const resolvedVoice = (voiceId && voiceId.trim()) || "21m00Tcm4TlvDq8ikWAM";

    if (!resolvedKey) {
      res.status(401).json({
        error: "Sir, voice service temporarily unavailable hai.",
        detail: "ElevenLabs API key missing.",
      });
      return;
    }

    const elevenResp = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(resolvedVoice)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": resolvedKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.52,
            similarity_boost: 0.78,
            style: 0.2,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!elevenResp.ok) {
      res.status(elevenResp.status).json({
        error: "Sir, voice service temporarily unavailable hai.",
      });
      return;
    }

    const arrayBuffer = await elevenResp.arrayBuffer();
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.from(arrayBuffer));
  } catch {
    res.status(502).json({ error: "Sir, voice service temporarily unavailable hai." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Yesmin AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
