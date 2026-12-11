import React, { useCallback, useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import type { CommunityMessage, UserProfile } from "../types";
import { formatIstTimestamp } from "../utils";

interface CommunityPageProps {
  user: UserProfile;
  selectedSection: string;
  channels: string[];
}

export const CommunityPage: React.FC<CommunityPageProps> = ({
  user,
  selectedSection,
  channels,
}) => {
  const [activeChannel, setActiveChannel] = useState(channels[0] || "General");
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const badgeSection =
    selectedSection === "Auto-detect" ? "" : `Sec ${selectedSection}`;
  const postingAs = badgeSection ? `${user.name} (${badgeSection})` : user.name;

  const loadMessages = useCallback(async () => {
    try {
      const params = new URLSearchParams({ channel: activeChannel, limit: "80" });
      const res = await fetch(`/api/community?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      // Ignore transient polling failures
    }
  }, [activeChannel]);

  useEffect(() => {
    void loadMessages();
    const interval = setInterval(() => {
      void loadMessages();
    }, 4000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeChannel]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: activeChannel,
          user_email: user.email,
          author_name: user.name,
          section: selectedSection === "Auto-detect" ? "" : selectedSection,
          content: trimmed.slice(0, 500),
        }),
      });
      if (res.ok) {
        setDraft("");
        await loadMessages();
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (msgId: number) => {
    const params = new URLSearchParams({ email: user.email });
    await fetch(`/api/community/${msgId}?${params.toString()}`, {
      method: "DELETE",
    });
    await loadMessages();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header & Channel Strip */}
      <div className="pb-4 border-b border-[rgba(245,245,242,0.14)] mb-4">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <div className="font-tech text-[0.66rem] text-[#F5E027] mb-1">
              03 // COMMS FEED
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F2] uppercase leading-none m-0">
              Campus Community Chat
            </h1>
          </div>

          <div className="flex items-center gap-2 font-tech text-[0.64rem] text-[#CCFF00] shrink-0">
            <span className="hud-pulse-dot" aria-hidden="true" />
            <span>SYNC 4S</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-7">
            <label
              htmlFor="community-channel-select"
              className="block font-tech text-[0.62rem] text-[#7C8494] mb-1.5"
            >
              Channel
            </label>
            <select
              id="community-channel-select"
              className="tactical-field cursor-pointer font-mono text-xs"
              value={activeChannel}
              onChange={(e) => setActiveChannel(e.target.value)}
            >
              {channels.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="community-posting-as"
              className="block font-tech text-[0.62rem] text-[#7C8494] mb-1.5"
            >
              Posting As
            </label>
            <input
              id="community-posting-as"
              type="text"
              className="tactical-field font-mono text-xs"
              value={postingAs}
              disabled
            />
          </div>
        </div>
      </div>

      {/* Live Feed */}
      <div className="flex-1 overflow-y-auto pr-1 pb-4 space-y-2.5">
        {messages.length === 0 ? (
          <div className="bg-[#15171C] border border-[rgba(245,245,242,0.12)] p-5">
            <div className="font-tech text-[0.66rem] text-[#00F0FF] mb-1">
              CHANNEL CLEAR // #{activeChannel.toUpperCase()}
            </div>
            <p className="text-sm text-[#B8BDC7] m-0">
              No messages in <strong className="text-[#F5F5F2]">{activeChannel}</strong>{" "}
              yet. Start the conversation below.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.user_email === user.email;
            const tsLabel = formatIstTimestamp(m.created_at);

            return (
              <article
                key={m.id}
                className={`msg-frame reveal-down ${
                  isMine ? "msg-frame-user" : "msg-frame-assistant"
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-1.5 border-b border-[rgba(245,245,242,0.08)] bg-[#0D0E11]/45">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-tech text-[0.64rem] text-[#7C8494]">
                    <span
                      className={
                        isMine ? "text-[#F5E027] font-bold" : "text-[#00F0FF] font-bold"
                      }
                    >
                      {m.author_name}
                    </span>
                    {m.section && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#B8BDC7]">SEC {m.section}</span>
                      </>
                    )}
                    {tsLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{tsLabel}</span>
                      </>
                    )}
                  </div>

                  {isMine && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(m.id)}
                      className="text-[#7C8494] hover:text-[#FF2E4C] transition-colors p-0.5 cursor-pointer shrink-0"
                      title="Delete message"
                      aria-label="Delete message"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="px-3.5 py-2.5 text-sm text-[#F5F5F2] whitespace-pre-wrap leading-relaxed">
                  {m.content}
                </div>
              </article>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Bottom Message Input */}
      <div className="pt-3 border-t border-[rgba(245,245,242,0.1)] bg-[#0D0E11]">
        <form onSubmit={handleSend} className="compose-dock flex items-center gap-2 p-2">
          <input
            type="text"
            maxLength={500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message #${activeChannel}...`}
            className="flex-1 bg-transparent text-[#F5F5F2] placeholder-[#7C8494] font-mono text-[0.84rem] px-2.5 py-1.5 outline-none"
          />
          <span className="font-tech text-[0.64rem] text-[#7C8494] hidden sm:inline px-1">
            {String(draft.length).padStart(3, "0")}/500
          </span>
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            className="btn-tactical btn-tactical-primary h-9 px-4 shrink-0"
          >
            <span className="hidden sm:inline">Send</span>
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
};
