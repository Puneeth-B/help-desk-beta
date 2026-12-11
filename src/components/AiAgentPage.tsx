import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUpRight, Mic, Send, Square, Volume2 } from "lucide-react";
import type { ChatMessage, ChatSession, UserProfile } from "../types";
import { blobToBase64 } from "../utils";
import { SteppedLoader } from "./TacticalPrimitives";

interface AiAgentPageProps {
  user: UserProfile;
  selectedSection: string;
  currentChat: ChatSession;
  onUpdateChat: (chatId: string, updater: (chat: ChatSession) => ChatSession) => void;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
}

const STARTERS = [
  {
    code: "Q.01",
    title: "C Lab Schedule",
    prompt: "When and where is Batch A1 C Lab?",
  },
  {
    code: "Q.02",
    title: "My Deadlines",
    prompt: "What upcoming deadlines or reminders do I have?",
  },
  {
    code: "Q.03",
    title: "Attendance Rules",
    prompt: "What is the minimum attendance required for exams?",
  },
  {
    code: "Q.04",
    title: "C Programming Help",
    prompt: "Explain pointers in C with a simple beginner example.",
  },
];

export const AiAgentPage: React.FC<AiAgentPageProps> = ({
  user,
  selectedSection,
  currentChat,
  onUpdateChat,
  pendingPrompt,
  onConsumePendingPrompt,
}) => {
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingReply, setStreamingReply] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [ttsLoadingIdx, setTtsLoadingIdx] = useState<number | null>(null);
  const [autoplayLatestIdx, setAutoplayLatestIdx] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentChat.messages.length, streamingReply]);

  const sendPrompt = useCallback(
    async (rawPrompt: string, isVoiceInput: boolean) => {
      const prompt = rawPrompt.trim();
      if (!prompt || isStreaming) return;

      setErrorMsg("");
      setStatusNote("");
      setIsStreaming(true);
      setStreamingReply("");
      setAutoplayLatestIdx(null);

      const chatId = currentChat.chat_id;
      const isFirstMessage = currentChat.messages.length === 0;
      const cleanTitle = prompt.replace(/^🎤\s*/, "").replace(/\n/g, " ").trim();
      const computedTitle = isFirstMessage
        ? cleanTitle.length > 26
          ? `${cleanTitle.slice(0, 26)}...`
          : cleanTitle || "New Chat"
        : currentChat.title;

      const userMsg: ChatMessage = { role: "user", content: prompt };

      onUpdateChat(chatId, (chat) => ({
        ...chat,
        title: computedTitle,
        messages: [...chat.messages, userMsg],
      }));

      try {
        const response = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            user_email: user.email,
            title: computedTitle,
            created_at: currentChat.created_at,
            prompt,
            selected_section: selectedSection,
            is_voice_input: isVoiceInput,
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error(`Server error (${response.status})`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let audioBase64: string | undefined;
        let audioMimeType: string | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() || "";

          for (const event of events) {
            const line = event
              .split("\n")
              .find((l) => l.startsWith("data: "));
            if (!line) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const data = JSON.parse(jsonStr);
              if (data.type === "chunk" && typeof data.text === "string") {
                accumulated += data.text;
                setStreamingReply(accumulated);
              } else if (data.type === "audio" && data.audioBase64) {
                audioBase64 = data.audioBase64;
                audioMimeType = data.mimeType || "audio/wav";
              } else if (data.type === "error") {
                setErrorMsg(data.message || "Error generating response.");
              } else if (data.type === "done") {
                const finalText = data.reply || accumulated;
                const assistantMsg: ChatMessage = {
                  role: "assistant",
                  content: finalText,
                  ...(audioBase64
                    ? { audioBase64, audioMimeType: audioMimeType || "audio/wav" }
                    : {}),
                };
                onUpdateChat(chatId, (chat) => {
                  const updatedMessages = [...chat.messages, assistantMsg];
                  if (audioBase64) {
                    setAutoplayLatestIdx(updatedMessages.length - 1);
                  }
                  return {
                    ...chat,
                    title: data.title || chat.title,
                    messages: updatedMessages,
                  };
                });
                setStreamingReply("");
              }
            } catch {
              // Skip malformed SSE chunks
            }
          }
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "All models are busy right now. Please try again in a few seconds."
        );
      } finally {
        setIsStreaming(false);
        setStreamingReply("");
      }
    },
    [
      currentChat.chat_id,
      currentChat.created_at,
      currentChat.messages.length,
      currentChat.title,
      isStreaming,
      onUpdateChat,
      selectedSection,
      user.email,
    ]
  );

  // Auto-fire quick prompts launched from HomePage
  useEffect(() => {
    if (pendingPrompt && !isStreaming) {
      const toSend = pendingPrompt;
      onConsumePendingPrompt?.();
      void sendPrompt(toSend, false);
    }
  }, [pendingPrompt, isStreaming, onConsumePendingPrompt, sendPrompt]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isStreaming) return;
    const text = inputText;
    setInputText("");
    void sendPrompt(text, false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (inputText.trim() && !isStreaming) {
        const text = inputText;
        setInputText("");
        void sendPrompt(text, false);
      }
    }
  };

  const toggleVoiceRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    setErrorMsg("");
    setStatusNote("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size === 0) return;

        setIsTranscribing(true);
        setStatusNote("TRANSCRIBING AUDIO INPUT");
        try {
          const base64 = await blobToBase64(audioBlob);
          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioBase64: base64, mimeType }),
          });
          const data = await res.json();
          const spoken = (data.text || "").trim();
          const typed = inputText.trim();

          if (!spoken && !typed) {
            setErrorMsg(
              "Couldn't catch that audio — try speaking a bit closer to the mic."
            );
          } else {
            const combined =
              typed && spoken
                ? `${typed}\n\n🎤 ${spoken}`
                : spoken
                  ? `🎤 ${spoken}`
                  : typed;
            setInputText("");
            void sendPrompt(combined, Boolean(spoken));
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error
              ? `Transcription error: ${err.message}`
              : "Couldn't transcribe audio."
          );
        } finally {
          setIsTranscribing(false);
          setStatusNote("");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg(
        "Microphone access was blocked. Allow microphone permission to use voice input."
      );
    }
  };

  const handlePlayMessageTts = async (idx: number, text: string) => {
    setTtsLoadingIdx(idx);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (data.audioBase64) {
        onUpdateChat(currentChat.chat_id, (chat) => ({
          ...chat,
          messages: chat.messages.map((m, i) =>
            i === idx
              ? {
                  ...m,
                  audioBase64: data.audioBase64,
                  audioMimeType: data.mimeType || "audio/wav",
                }
              : m
          ),
        }));
        setAutoplayLatestIdx(idx);
      } else if (data.error) {
        setErrorMsg(data.error);
      }
    } catch {
      setErrorMsg("Unable to generate voice playback right now.");
    } finally {
      setTtsLoadingIdx(null);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Scrollable Chat / Empty State Area */}
      <div className="flex-1 overflow-y-auto pr-1 pb-6">
        {currentChat.messages.length === 0 && !isStreaming ? (
          <div className="space-y-6">
            {/* Sleek Welcome Banner */}
            <div className="endfield-hero-frame p-6 sm:p-8 reveal-down">
              <div className="flex items-center justify-between gap-4 text-xs text-[var(--ink-muted)] mb-3">
                <span>AI Study Assistant</span>
                <span>Voice &amp; text ready</span>
              </div>

              <h1 className="font-scifi text-2xl sm:text-[2rem] font-semibold text-[var(--ink-primary)] leading-tight m-0 mb-3">
                Campus Helpdesk &amp; Study Agent
              </h1>

              <p className="text-sm sm:text-[0.94rem] text-[var(--ink-secondary)] leading-relaxed max-w-2xl m-0">
                Ask about verified 21-section timetables, C lab rooms, active campus
                deadlines, or walk through C, Python, Physics, and Math problems
                step-by-step.
              </p>
            </div>

            {/* Quick-Prompt Cards */}
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-3">
                <span>Suggested questions</span>
                <span>Click to ask</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTERS.map((card, idx) => (
                  <button
                    key={card.code}
                    type="button"
                    onClick={() => void sendPrompt(card.prompt, false)}
                    className={`bracket-card group text-left p-4 flex flex-col justify-between gap-2.5 cursor-pointer reveal-down stagger-${idx + 1}`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="text-xs font-medium text-[var(--accent-hazard)]">
                        {card.title}
                      </span>
                      <ArrowUpRight
                        size={15}
                        className="text-[var(--ink-muted)] group-hover:text-[var(--accent-hazard)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                      />
                    </div>
                    <span className="text-sm text-[var(--ink-primary)] leading-snug">
                      {card.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {currentChat.messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <article
                  key={idx}
                  className={`msg-frame reveal-down ${
                    isUser ? "msg-frame-user" : "msg-frame-assistant"
                  }`}
                >
                  {/* Clean Message Header */}
                  <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-[var(--hairline-subtle)]">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={
                          isUser
                            ? "text-[var(--accent-hazard)] font-medium"
                            : "text-[var(--accent-signal)] font-medium"
                        }
                      >
                        {isUser ? "You" : "Campus Agent"}
                      </span>
                    </div>

                    {!isUser && !msg.audioBase64 && (
                      <button
                        type="button"
                        onClick={() => void handlePlayMessageTts(idx, msg.content)}
                        disabled={ttsLoadingIdx === idx}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                        title="Play voice reply"
                      >
                        {ttsLoadingIdx === idx ? (
                          <SteppedLoader compact label="Generating audio" />
                        ) : (
                          <>
                            <Volume2 size={13} />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="px-4 py-3.5">
                    <div className="chat-prose">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {!isUser && msg.audioBase64 && (
                      <div className="mt-3 pt-3 border-t border-[var(--hairline-subtle)]">
                        <audio
                          controls
                          autoPlay={autoplayLatestIdx === idx}
                          src={`data:${msg.audioMimeType || "audio/wav"};base64,${msg.audioBase64}`}
                          className="h-8 max-w-full"
                        />
                      </div>
                    )}
                  </div>
                </article>
              );
            })}

            {isStreaming && (
              <article className="msg-frame msg-frame-assistant">
                <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-[var(--hairline-subtle)]">
                  <span className="text-xs font-medium text-[var(--accent-signal)]">
                    Campus Agent
                  </span>
                  <SteppedLoader compact label="Thinking" />
                </div>
                <div className="px-4 py-3.5 chat-prose">
                  {streamingReply ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {streamingReply + "▌"}
                    </ReactMarkdown>
                  ) : (
                    <SteppedLoader label="Checking campus knowledge base" />
                  )}
                </div>
              </article>
            )}
          </div>
        )}

        {statusNote && (
          <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-[var(--surface-panel)] border border-[var(--hairline-default)] flex items-center justify-between">
            <SteppedLoader label={statusNote} />
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 px-3.5 py-2.5 rounded-lg text-xs text-[var(--accent-danger)] bg-[var(--accent-danger)]/10 border border-[var(--accent-danger)]/35 whitespace-pre-wrap">
            {errorMsg}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Smooth Bottom Input Dock */}
      <div className="pt-3 border-t border-[var(--hairline-subtle)]">
        <form onSubmit={handleFormSubmit} className="compose-dock p-2">
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming || isTranscribing}
              placeholder="Ask about timetables, labs, deadlines, or code..."
              className="flex-1 bg-transparent text-[var(--ink-primary)] placeholder-[var(--ink-muted)] text-sm px-2.5 py-2 resize-none outline-none max-h-32"
            />

            <button
              type="button"
              onClick={() => void toggleVoiceRecording()}
              disabled={isStreaming || isTranscribing}
              title={isRecording ? "Stop recording" : "Speak with microphone"}
              className={`h-9 px-3 rounded-lg border flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                isRecording
                  ? "bg-[var(--accent-danger)] border-[var(--accent-danger)] text-white"
                  : "bg-[var(--surface-elevated)] border-[var(--hairline-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square size={12} />
                  <span>Stop</span>
                </>
              ) : (
                <Mic size={15} />
              )}
            </button>

            <button
              type="submit"
              disabled={!inputText.trim() || isStreaming || isTranscribing}
              className="btn-tactical btn-tactical-primary h-9 px-4 shrink-0"
              title="Send message"
            >
              <span className="hidden sm:inline">Send</span>
              <Send size={14} />
            </button>
          </div>
        </form>

        <p className="text-center text-[0.72rem] text-[var(--ink-muted)] mt-2 mb-0">
          AI responses may contain mistakes. Verify critical dates against official
          campus notices.
        </p>
      </div>
    </div>
  );
};
