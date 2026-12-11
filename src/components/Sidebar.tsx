import React from "react";
import { Download, LogOut, Plus, Trash2, X } from "lucide-react";
import type { ActivePage, AppMeta, ChatSession, UserProfile } from "../types";
import { downloadTextFile, formatChatLog } from "../utils";
import { ScrambleLabel } from "./TacticalPrimitives";

interface SidebarProps {
  user: UserProfile;
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  selectedSection: string;
  onSelectSection: (section: string) => void;
  meta: AppMeta;
  chats: ChatSession[];
  currentChatId: string;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onClearAllChats: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activePage,
  onSelectPage,
  selectedSection,
  onSelectSection,
  meta,
  chats,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClearAllChats,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const currentChat = chats.find((c) => c.chat_id === currentChatId);

  const navItems: { id: ActivePage; idx: string; label: string }[] = [
    { id: "ai", idx: "01", label: "AI AGENT" },
    { id: "deadlines", idx: "02", label: "DEADLINES" },
    { id: "community", idx: "03", label: "COMMUNITY" },
  ];

  const activeNavIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activePage)
  );

  const handleDownloadChat = () => {
    if (!currentChat || currentChat.messages.length === 0) return;
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
    downloadTextFile(
      formatChatLog(currentChat),
      `campus_chat_${stamp}.txt`,
      "text/plain;charset=utf-8"
    );
  };

  const sidebarContent = (
    <aside className="sidebar-rail w-[280px] h-full flex flex-col overflow-hidden shrink-0">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[rgba(245,245,242,0.14)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-tech text-[0.62rem] text-[#F5E027] mb-0.5">
            BIET // HELPDESK
          </div>
          <h2 className="font-display text-lg font-bold text-[#F5F5F2] leading-none m-0 tracking-tight truncate">
            CAMPUS AGENT
          </h2>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden text-[#7C8494] hover:text-[#F5E027] p-1.5 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      </div>

      {/* Operator Profile Strip */}
      <div className="px-4 py-3 border-b border-[rgba(245,245,242,0.08)] bg-[#0D0E11]/60">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-tech text-[0.62rem] text-[#00F0FF]">OPERATOR</span>
          <span className="font-tech text-[0.62rem] text-[#7C8494]">ACTIVE</span>
        </div>
        <div className="font-display text-sm font-semibold text-[#F5F5F2] uppercase truncate">
          {user.name}
        </div>
        <div className="font-mono text-[0.7rem] text-[#7C8494] truncate mt-0.5">
          {user.email}
        </div>
      </div>

      {/* Primary Module Navigation with Sliding Active Bar & Scramble Hover */}
      <div className="px-4 py-3 border-b border-[rgba(245,245,242,0.14)]">
        <div className="font-tech text-[0.62rem] text-[#7C8494] mb-2">
          MODULES
        </div>
        <div
          className="relative flex flex-col"
          role="radiogroup"
          aria-label="Navigate"
        >
          {/* Sliding Vertical Indicator Bar */}
          <div
            aria-hidden="true"
            className="absolute left-0 top-0 w-[3px] h-[42px] bg-[#F5E027] pointer-events-none z-10"
            style={{
              transform: `translateY(${activeNavIndex * 42}px)`,
              transition: "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />

          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                className={`h-[42px] w-full pl-3.5 pr-3 flex items-center justify-between border-b border-[rgba(245,245,242,0.06)] last:border-b-0 cursor-pointer transition-colors duration-150 ${
                  isActive
                    ? "bg-[#1C1F26] text-[#F5E027]"
                    : "bg-transparent text-[#B8BDC7] hover:bg-[#15171C] hover:text-[#F5F5F2]"
                }`}
              >
                <span className="flex items-center gap-2.5 font-tech text-[0.73rem] whitespace-nowrap">
                  <span
                    className={
                      isActive ? "text-[#CCFF00] font-bold" : "text-[#7C8494]"
                    }
                  >
                    {item.idx}
                  </span>
                  <ScrambleLabel text={item.label} />
                </span>
                <span
                  className={`font-mono text-[0.65rem] transition-opacity ${
                    isActive ? "opacity-100 text-[#CCFF00]" : "opacity-0"
                  }`}
                  aria-hidden="true"
                >
                  [ON]
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Selector & Loaded Index Telemetry */}
      <div className="px-4 py-3 border-b border-[rgba(245,245,242,0.14)] space-y-2.5">
        <div>
          <label
            htmlFor="sidebar-section-select"
            className="block font-tech text-[0.62rem] text-[#7C8494] mb-1.5"
          >
            YOUR SECTION
          </label>
          <select
            id="sidebar-section-select"
            className="tactical-field cursor-pointer font-mono text-xs"
            value={selectedSection}
            onChange={(e) => onSelectSection(e.target.value)}
          >
            <option value="Auto-detect">Auto-detect</option>
            {meta.sections.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>
        </div>

        {/* Clean Unboxed Telemetry Readout */}
        <div className="flex items-center justify-between font-tech text-[0.64rem] text-[#7C8494] pt-0.5">
          <span>
            <span className="text-[#CCFF00]">{String(meta.campusTopicCount).padStart(2, "0")}</span>{" "}
            TOPICS
          </span>
          <span aria-hidden="true">/</span>
          <span>
            <span className="text-[#F5E027]">{String(meta.sectionCount).padStart(2, "0")}</span>{" "}
            TIMETABLES
          </span>
        </div>
      </div>

      {/* AI Agent Saved Sessions */}
      {activePage === "ai" ? (
        <div className="flex-1 flex flex-col min-h-0 px-4 py-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="btn-tactical btn-tactical-primary w-full py-2.5 px-3 mb-3 justify-between"
          >
            <span>New Chat</span>
            <Plus size={14} />
          </button>

          <div className="flex items-center justify-between font-tech text-[0.62rem] text-[#7C8494] mb-2">
            <span>SAVED CHAT LOGS</span>
            <span>{String(chats.length).padStart(2, "0")}</span>
          </div>

          <div className="space-y-1 overflow-y-auto flex-1 pr-0.5 mb-3">
            {[...chats].reverse().map((chat) => {
              const isActive = chat.chat_id === currentChatId;
              return (
                <div
                  key={chat.chat_id}
                  className={`group flex items-stretch border transition-colors duration-150 ${
                    isActive
                      ? "bg-[#1C1F26] border-[#F5E027]/60"
                      : "bg-[#15171C]/60 border-[rgba(245,245,242,0.08)] hover:border-[rgba(245,245,242,0.24)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChat(chat.chat_id);
                      onCloseMobile();
                    }}
                    className={`flex-1 min-w-0 text-left px-2.5 py-2 text-xs font-mono truncate cursor-pointer ${
                      isActive
                        ? "text-[#F5E027] font-semibold"
                        : "text-[#B8BDC7] hover:text-[#F5F5F2]"
                    }`}
                    title={chat.title}
                  >
                    {chat.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChat(chat.chat_id)}
                    className="px-2 text-[#7C8494] hover:bg-[#FF2E4C] hover:text-[#F5F5F2] border-l border-[rgba(245,245,242,0.08)] transition-colors cursor-pointer shrink-0"
                    title="Delete chat"
                    aria-label="Delete chat"
                  >
                    <X size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[rgba(245,245,242,0.08)]">
            {currentChat && currentChat.messages.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadChat}
                className="btn-tactical btn-tactical-secondary w-full py-2 px-3 justify-between"
              >
                <span>Export Log (.txt)</span>
                <Download size={13} />
              </button>
            )}

            <button
              type="button"
              onClick={onClearAllChats}
              className="btn-tactical btn-tactical-danger w-full py-2 px-3 justify-between"
            >
              <span>Clear All Logs</span>
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Footer Logout */}
      <div className="px-4 py-3 border-t border-[rgba(245,245,242,0.14)] bg-[#0D0E11]/50">
        <button
          type="button"
          onClick={onLogout}
          className="btn-tactical btn-tactical-ghost w-full py-2 px-3 justify-between"
        >
          <span>Log Out</span>
          <LogOut size={13} />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:block h-full">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="h-full reveal-right">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#0D0E11]/80"
            onClick={onCloseMobile}
          />
        </div>
      )}
    </>
  );
};
