import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";

// ---------------------------------------------------------------------------
// 1. Types & Constants
// ---------------------------------------------------------------------------
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  audioBase64?: string;
  audioMimeType?: string;
}

interface ChatRecord {
  chat_id: string;
  user_email: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
}

interface DeadlineRecord {
  id: number;
  user_email: string;
  author_name: string;
  title: string;
  subject: string;
  due_date: string;
  due_time: string;
  scope: "personal" | "shared";
  section: string;
  notes: string;
  completed: boolean;
}

interface CommunityMessageRecord {
  id: number;
  channel: string;
  user_email: string;
  author_name: string;
  section: string;
  content: string;
  created_at: string;
}

interface SectionInfo {
  cycle: string;
  branch: string;
  room: string;
  batches?: string;
  instructors: Record<string, string>;
  schedule: Record<string, string>;
}

interface TimetablesData {
  institute: string;
  semester: string;
  course_codes: Record<string, string>;
  sections: Record<string, SectionInfo>;
}

const CHANNELS = [
  "General",
  "Physics Cycle (A–J)",
  "Chemistry Cycle (K–U)",
  "Study Doubts",
  "Exams & Labs",
];

const CHAT_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"];

// ---------------------------------------------------------------------------
// 2. Load Static Campus Knowledge Base
// ---------------------------------------------------------------------------
const ROOT_DIR = process.cwd();
const campusData: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, "campus_data.json"), "utf-8")
);
const timetablesData: TimetablesData = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, "timetables.json"), "utf-8")
);

// ---------------------------------------------------------------------------
// 3. Gemini Clients (Server-Side Only)
// ---------------------------------------------------------------------------
function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    }),
    ttsAi: new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    }),
  };
}

let cachedClients: ReturnType<typeof getAiClients> | null = null;
function ensureAiClients() {
  if (!cachedClients) {
    cachedClients = getAiClients();
  }
  return cachedClients;
}

// ---------------------------------------------------------------------------
// 4. In-Memory Data Store (Replaces Supabase for Ephemeral Container Runtime)
// ---------------------------------------------------------------------------
const chatsStore = new Map<string, ChatRecord>();
const deadlinesStore: DeadlineRecord[] = [];
const communityStore: CommunityMessageRecord[] = [];
let nextDeadlineId = 1;
let nextCommunityId = 1;

function getIstDateString(): string {
  const now = new Date();
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    month: "long",
    day: "2-digit",
    year: "numeric",
  }).format(now);
}

function getDeadlinesForUser(email: string, chosenSection: string): DeadlineRecord[] {
  const personal = deadlinesStore.filter(
    (d) => d.scope === "personal" && d.user_email === email
  );
  let shared = deadlinesStore.filter((d) => d.scope === "shared");
  if (chosenSection && chosenSection !== "Auto-detect") {
    shared = shared.filter(
      (d) => !d.section || d.section === "All" || d.section === chosenSection
    );
  }
  return [...personal, ...shared].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.due_date !== b.due_date) return a.due_date.localeCompare(b.due_date);
    return (a.due_time || "09:00").localeCompare(b.due_time || "09:00");
  });
}

// ---------------------------------------------------------------------------
// 5. System Prompt Builder & TTS Helper
// ---------------------------------------------------------------------------
function buildSystemPrompt(
  userText: string,
  chosenSection: string,
  upcomingDeadlines: DeadlineRecord[]
): string {
  let sec: string | null = null;
  if (chosenSection && chosenSection !== "Auto-detect") {
    sec = chosenSection;
  } else {
    const match = userText.match(
      /\b(?:section|sec)\s*([a-u])\b|\b([a-u])\s*(?:section|sec)\b/i
    );
    if (match) {
      sec = (match[1] || match[2]).toUpperCase();
    }
  }

  let ttContext: Record<string, unknown>;
  if (sec && timetablesData.sections[sec]) {
    ttContext = {
      section: sec,
      details: timetablesData.sections[sec],
      course_codes: timetablesData.course_codes,
    };
  } else {
    const availableSections: Record<string, string> = {};
    for (const [k, v] of Object.entries(timetablesData.sections)) {
      availableSections[k] = `${v.branch} (${v.cycle}, Room ${v.room})`;
    }
    ttContext = {
      available_sections: availableSections,
      note: "Ask the student which section (A–U) they belong to if they want a full timetable.",
    };
  }

  const activeDeadlines = upcomingDeadlines
    .filter((d) => !d.completed)
    .slice(0, 10)
    .map((d) => ({
      title: d.title,
      subject: d.subject || "",
      due_date: d.due_date,
      due_time: d.due_time || "",
      scope: d.scope,
      section: d.section || "All",
    }));

  const todayStr = getIstDateString();

  return `
You are a friendly, helpful college senior acting as a Campus Helpdesk and Academic Tutor.
Today's date is ${todayStr}.

TONE & STYLE:
- Speak naturally, warmly, and concisely. Never invent dates, rooms, or timings.
- Standard college breaks: Short Break is 10:00 AM - 10:30 AM; Lunch Break is 12:30 PM - 2:00 PM. Any other unlisted morning/afternoon hour is a free slot.

VERIFIED CAMPUS INFO:
${JSON.stringify(campusData, null, 2)}

RELEVANT TIMETABLE DATA (Source: BIET I-Semester Time Table 2026-27):
${JSON.stringify(ttContext)}

STUDENT & CAMPUS DEADLINES:
${JSON.stringify(activeDeadlines)}

RULES:
- Use exact timings from the timetable data above and translate course codes into full subject names.
- If there is any clash on C Lab room numbers or batch slots, treat the CSE Master Lab Time Table as the latest source.
- Cite the exact source shown in the data (never cite the C Lab sheet for regular class timetables).
- For academic doubts (C, Python, Physics, Math), explain clearly step-by-step with simple examples.
`.trim();
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "Check the code snippet on screen.")
    .replace(/[#*`_~>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function generateSpeechBase64(text: string): Promise<string | null> {
  const clean = cleanTextForSpeech(text);
  if (!clean) return null;

  const { ttsAi } = ensureAiClients();
  const response = await ttsAi.models.generateContent({
    model: "gemini-3.8-flash-lite-tts",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: clean.slice(0, 1500),
            speechMetadata: {
              style: "Friendly, warm, clear college mentor",
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio || null;
}

// ---------------------------------------------------------------------------
// 6. Express Application & API Routes
// ---------------------------------------------------------------------------
const app = express();
app.use(express.json({ limit: "15mb" }));

// Metadata endpoint
app.get("/api/meta", (_req: Request, res: Response) => {
  res.json({
    campusTopicCount: Object.keys(campusData).length,
    sectionCount: Object.keys(timetablesData.sections).length,
    sections: Object.keys(timetablesData.sections),
    channels: CHANNELS,
    institute: timetablesData.institute,
    semester: timetablesData.semester,
  });
});

// Chats CRUD
app.get("/api/chats", (req: Request, res: Response) => {
  const email = String(req.query.email || "").trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: "Missing email parameter" });
    return;
  }
  const userChats = Array.from(chatsStore.values())
    .filter((c) => c.user_email === email)
    .sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  res.json({ chats: userChats });
});

app.post("/api/chats", (req: Request, res: Response) => {
  const { chat_id, user_email, title, created_at } = req.body || {};
  if (!chat_id || !user_email) {
    res.status(400).json({ error: "chat_id and user_email are required" });
    return;
  }
  const normalizedEmail = String(user_email).trim().toLowerCase();
  const existing = chatsStore.get(chat_id);
  const record: ChatRecord = {
    chat_id,
    user_email: normalizedEmail,
    title: title || existing?.title || "New Chat",
    created_at: created_at || existing?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    messages: existing?.messages || [],
  };
  chatsStore.set(chat_id, record);
  res.json({ chat: record });
});

app.delete("/api/chats/:chatId", (req: Request, res: Response) => {
  const chatId = String(req.params.chatId || "");
  const email = String(req.query.email || "").trim().toLowerCase();
  const existing = chatsStore.get(chatId);
  if (existing && (!email || existing.user_email === email)) {
    chatsStore.delete(chatId);
  }
  res.json({ ok: true });
});

app.delete("/api/chats", (req: Request, res: Response) => {
  const email = String(req.query.email || "").trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: "Missing email parameter" });
    return;
  }
  for (const [id, chat] of chatsStore.entries()) {
    if (chat.user_email === email) {
      chatsStore.delete(id);
    }
  }
  res.json({ ok: true });
});

// Streaming AI Agent Chat
app.post("/api/chat/stream", async (req: Request, res: Response) => {
  const {
    chat_id,
    user_email,
    title,
    created_at,
    prompt,
    selected_section = "Auto-detect",
    is_voice_input = false,
  } = req.body || {};

  if (!chat_id || !user_email || !prompt || !String(prompt).trim()) {
    res.status(400).json({ error: "chat_id, user_email, and prompt are required" });
    return;
  }

  const normalizedEmail = String(user_email).trim().toLowerCase();
  const promptText = String(prompt).trim();

  let chat = chatsStore.get(chat_id);
  if (!chat) {
    chat = {
      chat_id,
      user_email: normalizedEmail,
      title: title || "New Chat",
      created_at: created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      messages: [],
    };
    chatsStore.set(chat_id, chat);
  }

  if (chat.messages.length === 0) {
    const cleanTitle = promptText.replace(/^🎤\s*/, "").replace(/\n/g, " ").trim();
    chat.title =
      cleanTitle.length > 26 ? `${cleanTitle.slice(0, 26)}...` : cleanTitle || "New Chat";
  }

  chat.messages.push({ role: "user", content: promptText });
  chat.updated_at = new Date().toISOString();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const { ai } = ensureAiClients();
    const upcomingDeadlines = getDeadlinesForUser(normalizedEmail, selected_section);
    const systemInstruction = buildSystemPrompt(
      promptText,
      selected_section,
      upcomingDeadlines
    );

    const history = chat.messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    let fullReply = "";
    let lastError: unknown = null;

    for (const modelName of CHAT_MODELS) {
      try {
        fullReply = "";
        const stream = await ai.models.generateContentStream({
          model: modelName,
          contents: history,
          config: {
            systemInstruction,
          },
        });

        for await (const chunk of stream) {
          if (chunk.text) {
            fullReply += chunk.text;
            sendEvent({ type: "chunk", text: chunk.text });
          }
        }

        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        fullReply = "";
      }
    }

    if (lastError || !fullReply) {
      const errMsg =
        lastError instanceof Error
          ? lastError.message
          : "All models are busy right now. Please try again in a few seconds.";
      sendEvent({
        type: "error",
        message: `All models are busy right now. Please try again in a few seconds.\n\nDetails: ${errMsg}`,
      });
      res.end();
      return;
    }

    const assistantMsg: ChatMessage = { role: "assistant", content: fullReply };

    if (is_voice_input) {
      try {
        const audioBase64 = await generateSpeechBase64(fullReply);
        if (audioBase64) {
          assistantMsg.audioBase64 = audioBase64;
          assistantMsg.audioMimeType = "audio/wav";
          sendEvent({
            type: "audio",
            audioBase64,
            mimeType: "audio/wav",
          });
        }
      } catch {
        // Non-fatal: still deliver text reply even if TTS fails
      }
    }

    chat.messages.push(assistantMsg);
    chat.updated_at = new Date().toISOString();

    sendEvent({
      type: "done",
      reply: fullReply,
      title: chat.title,
    });
    res.end();
  } catch (err) {
    const errMsg =
      err instanceof Error ? err.message : "Failed to connect to Gemini API.";
    sendEvent({ type: "error", message: errMsg });
    res.end();
  }
});

// Audio Transcription
app.post("/api/transcribe", async (req: Request, res: Response) => {
  const { audioBase64, mimeType = "audio/webm" } = req.body || {};
  if (!audioBase64) {
    res.status(400).json({ error: "audioBase64 is required" });
    return;
  }

  try {
    const { ai } = ensureAiClients();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: String(mimeType),
              data: String(audioBase64),
            },
          },
          {
            text: "Transcribe this voice message accurately. Return ONLY the spoken words with no extra commentary.",
          },
        ],
      },
    });
    res.json({ text: (response.text || "").trim() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Audio transcription failed";
    res.status(500).json({ error: msg });
  }
});

// On-Demand TTS
app.post("/api/tts", async (req: Request, res: Response) => {
  const { text } = req.body || {};
  if (!text || !String(text).trim()) {
    res.status(400).json({ error: "text is required" });
    return;
  }
  try {
    const audioBase64 = await generateSpeechBase64(String(text));
    if (!audioBase64) {
      res.status(422).json({ error: "No speakable text found" });
      return;
    }
    res.json({ audioBase64, mimeType: "audio/wav" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Speech synthesis failed";
    res.status(500).json({ error: msg });
  }
});

// Deadlines CRUD
app.get("/api/deadlines", (req: Request, res: Response) => {
  const email = String(req.query.email || "").trim().toLowerCase();
  const section = String(req.query.section || "Auto-detect");
  if (!email) {
    res.status(400).json({ error: "Missing email parameter" });
    return;
  }
  const deadlines = getDeadlinesForUser(email, section);
  res.json({ deadlines });
});

app.post("/api/deadlines", (req: Request, res: Response) => {
  const body = req.body || {};
  if (!body.user_email || !body.title || !body.due_date) {
    res.status(400).json({ error: "user_email, title, and due_date are required" });
    return;
  }

  const record: DeadlineRecord = {
    id: nextDeadlineId++,
    user_email: String(body.user_email).trim().toLowerCase(),
    author_name: String(body.author_name || "Student").trim(),
    title: String(body.title).trim(),
    subject: String(body.subject || "").trim(),
    due_date: String(body.due_date).trim(),
    due_time: String(body.due_time || "09:00").trim(),
    scope: body.scope === "shared" ? "shared" : "personal",
    section: String(body.section || "All").trim(),
    notes: String(body.notes || "").trim(),
    completed: false,
  };
  deadlinesStore.push(record);
  res.status(201).json({ deadline: record });
});

app.patch("/api/deadlines/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { completed, user_email } = req.body || {};
  const email = String(user_email || "").trim().toLowerCase();
  const item = deadlinesStore.find((d) => d.id === id);
  if (!item) {
    res.status(404).json({ error: "Deadline not found" });
    return;
  }
  if (email && item.user_email !== email) {
    res.status(403).json({ error: "Not authorized to modify this deadline" });
    return;
  }
  item.completed = Boolean(completed);
  res.json({ deadline: item });
});

app.delete("/api/deadlines/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const email = String(req.query.email || "").trim().toLowerCase();
  const idx = deadlinesStore.findIndex(
    (d) => d.id === id && (!email || d.user_email === email)
  );
  if (idx !== -1) {
    deadlinesStore.splice(idx, 1);
  }
  res.json({ ok: true });
});

// Community Chat CRUD
app.get("/api/community", (req: Request, res: Response) => {
  const channel = String(req.query.channel || "General");
  const limit = Math.min(Number(req.query.limit) || 80, 200);
  const msgs = communityStore
    .filter((m) => m.channel === channel)
    .slice(-limit);
  res.json({ messages: msgs });
});

app.post("/api/community", (req: Request, res: Response) => {
  const { channel, user_email, author_name, section = "", content } = req.body || {};
  if (!channel || !user_email || !content || !String(content).trim()) {
    res.status(400).json({ error: "channel, user_email, and content are required" });
    return;
  }
  const record: CommunityMessageRecord = {
    id: nextCommunityId++,
    channel: String(channel),
    user_email: String(user_email).trim().toLowerCase(),
    author_name: String(author_name || "Student").trim(),
    section: String(section || "").trim(),
    content: String(content).trim().slice(0, 500),
    created_at: new Date().toISOString(),
  };
  communityStore.push(record);
  res.status(201).json({ message: record });
});

app.delete("/api/community/:id", (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const email = String(req.query.email || "").trim().toLowerCase();
  const idx = communityStore.findIndex(
    (m) => m.id === id && (!email || m.user_email === email)
  );
  if (idx !== -1) {
    communityStore.splice(idx, 1);
  }
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// 7. Vite Dev Middleware / Production Static Server
// ---------------------------------------------------------------------------
async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Campus Helpdesk & Study Agent running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
