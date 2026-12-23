import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Dedicated module-scope audio client (v1beta required for Gemini 3.8 TTS)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const VOICE_PROFILES: Record<string, { voice: string; style: string }> = {
  adam: {
    voice: "Puck",
    style:
      "Young Arab man in his twenties speaking clear natural Modern Standard Arabic, slightly tense, surprised, and cautious while exploring a dark abandoned toy factory",
  },
  yassin: {
    voice: "Charon",
    style:
      "Quiet mysterious young Arab man speaking calm reflective Modern Standard Arabic, recorded on an old cassette tape with subtle sadness",
  },
  vexor: {
    voice: "Zephyr",
    style:
      "Playful childlike eerie voice for VEXOR speaking clear Modern Standard Arabic, sounding sweet and welcoming at first yet strangely unsettling and hollow",
  },
  grimlock: {
    voice: "Fenrir",
    style:
      "Deep slow heavy gravelly voice of GRIMLOCK, an old giant amber-yellow toy bear speaking Modern Standard Arabic, somber and warning",
  },
  jinx: {
    voice: "Puck",
    style:
      "Eerie playful mischievous clown voice for JINX speaking Modern Standard Arabic with bright weird cheerfulness and a light chilling chuckle",
  },
  moon: {
    voice: "Charon",
    style:
      "Very deep calm authoritative creepy voice echoing softly, speaking slow dramatic Modern Standard Arabic like an ancient master machine",
  },
};

const ttsCache = new Map<string, Buffer>();
const MAX_TTS_CACHE = 80;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/dreamland/tts", async (req: Request, res: Response) => {
    const rawSpeaker = typeof req.body?.speaker === "string" ? req.body.speaker.trim() : "";
    const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";

    if (!VOICE_PROFILES[rawSpeaker]) {
      res.status(400).json({ error: "Unsupported speaker" });
      return;
    }
    if (!rawText || rawText.length > 360) {
      res.status(400).json({ error: "Invalid text length" });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: "GEMINI_API_KEY is not configured" });
      return;
    }

    const cleanText = rawText.replace(/[«»]/g, "").trim();
    const cacheKey = `${rawSpeaker}:${cleanText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(cached);
      return;
    }

    const profile = VOICE_PROFILES[rawSpeaker];
    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: profile.style,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "ar-SA",
              voice: profile.voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "No audio returned by TTS model" });
        return;
      }

      const wavBuf = Buffer.from(audio.data, "base64");
      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, wavBuf);

      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(wavBuf);
    } catch (err) {
      console.error("Dreamland TTS error:", err);
      res.status(502).json({ error: "TTS generation failed" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
