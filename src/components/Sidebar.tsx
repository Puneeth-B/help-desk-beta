import React from "react";
import {
  CalendarClock,
  Download,
  Home,
  LogOut,
  MessageSquare,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ActivePage, AppMeta, ChatSession, UserProfile } from "../types";
import { downloadTextFile, formatChatLog } from "../utils";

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
  onOpenTheme: () => void;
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
  onOpenTheme,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const currentChat = chats.find((c) => c.chat_id === currentChatId);

  const navItems: {
    id: ActivePage;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "home", label: "Home", icon: <Home size={15} /> },
    { id: "ai", label: "AI Agent", icon: <Sparkles size={15} /> },
    { id: "deadlines", label: "Deadlines", icon: <CalendarClock size={15} /> },
    { id: "community", label: "Community", icon: <MessageSquare size={15} /> },
  ];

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
    <aside className="sidebar-rail w-[268px] h-full flex flex-col overflow-hidden shrink-0">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[var(--hairline-subtle)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onSelectPage("home");
            onCloseMobile();
          }}
          className="min-w-0 text-left cursor-pointer group"
        >
          <h2 className="font-scifi text-[0.98rem] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-hazard)] transition-colors leading-tight m-0 truncate">
            BIET Campus Agent
          </h2>
          <div className="text-[0.72rem] text-[var(--ink-muted)] mt-0.5 truncate">
            {meta.semester}
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden text-[var(--ink-muted)] hover:text-[var(--ink-primary)] p-1.5 rounded-lg cursor-pointer transition-colors"
          aria-label="Close sidebar"
        >
          <X size={17} />
        </button>
      </div>

      {/* User Strip */}
      <div className="px-4 py-3 border-b border-[var(--hairline-subtle)]">
        <div className="text-sm font-medium text-[var(--ink-primary)] truncate">
          {user.name}
        </div>
        <div className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
          {user.email}
        </div>
      </div>

      {/* Primary Navigation */}
      <div className="px-3 py-3 border-b border-[var(--hairline-subtle)]">
        <div className="px-2 text-[0.68rem] font-medium text-[var(--ink-muted)] mb-1.5">
          Workspace
        </div>
        <div className="space-y-0.5" role="radiogroup" aria-label="Navigate">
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
                className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-[0.84rem] font-medium cursor-pointer transition-colors duration-150 ${
                  isActive
                    ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--hairline-default)]"
                    : "border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-panel)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span
                  className={
                    isActive
                      ? "text-[var(--accent-hazard)]"
                      : "text-[var(--ink-muted)]"
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Selector */}
      <div className="px-4 py-3 border-b border-[var(--hairline-subtle)] space-y-2.5">
        <div>
          <label
            htmlFor="sidebar-section-select"
            className="block text-[0.72rem] font-medium text-[var(--ink-muted)] mb-1.5"
          >
            Your Section
          </label>
          <select
            id="sidebar-section-select"
            className="tactical-field cursor-pointer text-xs"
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

        <div className="flex items-center gap-2 text-[0.72rem] text-[var(--ink-muted)] tabular-data">
          <span>{meta.campusTopicCount} topics</span>
          <span aria-hidden="true">·</span>
          <span>{meta.sectionCount} timetables</span>
        </div>
      </div>

      {/* AI Agent Saved Sessions */}
      {activePage === "ai" ? (
        <div className="flex-1 flex flex-col min-h-0 px-3 py-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="btn-tactical btn-tactical-primary w-full py-2 px-3 mb-3 justify-between"
          >
            <span>New chat</span>
            <Plus size={14} />
          </button>

          <div className="flex items-center justify-between px-1 text-[0.7rem] font-medium text-[var(--ink-muted)] mb-1.5 tabular-data">
            <span>Saved chats</span>
            <span>{chats.length}</span>
          </div>

          <div className="space-y-1 overflow-y-auto flex-1 pr-0.5 mb-3">
            {[...chats].reverse().map((chat) => {
              const isActive = chat.chat_id === currentChatId;
              return (
                <div
                  key={chat.chat_id}
                  className={`group flex items-center rounded-lg border transition-colors duration-150 ${
                    isActive
                      ? "bg-[var(--surface-elevated)] border-[var(--hairline-strong)]"
                      : "bg-transparent border-transparent hover:bg-[var(--surface-panel)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChat(chat.chat_id);
                      onCloseMobile();
                    }}
                    className={`flex-1 min-w-0 text-left px-2.5 py-2 text-xs truncate cursor-pointer ${
                      isActive
                        ? "text-[var(--ink-primary)] font-medium"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                    title={chat.title}
                  >
                    {chat.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChat(chat.chat_id)}
                    className="p-1.5 mr-1 rounded-md text-[var(--ink-muted)] opacity-60 group-hover:opacity-100 hover:text-[var(--accent-danger)] transition-colors cursor-pointer shrink-0"
                    title="Delete chat"
                    aria-label="Delete chat"
                  >
                    <X size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--hairline-subtle)]">
            {currentChat && currentChat.messages.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadChat}
                className="btn-tactical btn-tactical-secondary w-full py-2 px-3 justify-between"
              >
                <span>Export log (.txt)</span>
                <Download size={13} />
              </button>
            )}

            <button
              type="button"
              onClick={onClearAllChats}
              className="btn-tactical btn-tactical-danger w-full py-2 px-3 justify-between"
            >
              <span>Clear all chats</span>
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Footer Theme & Logout */}
      <div className="px-3 py-3 border-t border-[var(--hairline-subtle)] space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onOpenTheme();
            onCloseMobile();
          }}
          className="btn-tactical btn-tactical-secondary w-full py-2 px-3 justify-between"
        >
          <span>Appearance</span>
          <Palette size={14} />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="btn-tactical btn-tactical-ghost w-full py-2 px-3 justify-between"
        >
          <span>Sign out</span>
          <LogOut size={14} />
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
            className="flex-1 bg-black/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
        </div>
      )}
    </>
  );
};
