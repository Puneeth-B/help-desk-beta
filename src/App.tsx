import React, { useCallback, useEffect, useState } from "react";
import { Menu, Palette } from "lucide-react";
import type {
  ActivePage,
  AppMeta,
  ChatSession,
  ThemeConfig,
  UserProfile,
} from "./types";
import { formatIstHudClock, formatIstShortDateTime } from "./utils";
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  loadStoredTheme,
} from "./theme";
import { LoginGate } from "./components/LoginGate";
import { Sidebar } from "./components/Sidebar";
import { HomePage } from "./components/HomePage";
import { AiAgentPage } from "./components/AiAgentPage";
import { DeadlinesPage } from "./components/DeadlinesPage";
import { CommunityPage } from "./components/CommunityPage";
import { TacticalPointerOverlay } from "./components/TacticalPointerOverlay";
import { ThemeCustomizerDrawer } from "./components/ThemeCustomizerDrawer";

const DEFAULT_META: AppMeta = {
  campusTopicCount: 7,
  sectionCount: 21,
  sections: [
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U",
  ],
  channels: [
    "General",
    "Physics Cycle (A–J)",
    "Chemistry Cycle (K–U)",
    "Study Doubts",
    "Exams & Labs",
  ],
  institute: "Bapuji Institute of Engineering & Technology (BIET), Davangere - 577 004",
  semester: "I Semester B.E. (2026-2027)",
};

const STORAGE_USER_KEY = "biet_helpdesk_user";
const STORAGE_SECTION_KEY = "biet_helpdesk_section";

function createBlankChat(email: string): ChatSession {
  return {
    chat_id: crypto.randomUUID(),
    user_email: email,
    title: "New Chat",
    created_at: formatIstShortDateTime(),
    messages: [],
  };
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [theme, setTheme] = useState<ThemeConfig>(() => loadStoredTheme());
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);

  const [activePage, setActivePage] = useState<ActivePage>("home");
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<string>(() => {
    return localStorage.getItem(STORAGE_SECTION_KEY) || "Auto-detect";
  });
  const [meta, setMeta] = useState<AppMeta>(DEFAULT_META);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string>("");
  const [hudTime, setHudTime] = useState<string>(() => formatIstHudClock());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Sync theme variables & persist
  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  // Load campus & timetable metadata
  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((data) => {
        if (data && Array.isArray(data.sections)) {
          setMeta(data);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_META
      });
  }, []);

  // Update IST HUD clock every 30s
  useEffect(() => {
    const timer = setInterval(() => {
      setHudTime(formatIstHudClock());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Persist section selection
  const handleSelectSection = (sec: string) => {
    setSelectedSection(sec);
    localStorage.setItem(STORAGE_SECTION_KEY, sec);
  };

  // Hydrate chats on login
  const hydrateUserChats = useCallback(async (email: string) => {
    try {
      const params = new URLSearchParams({ email });
      const res = await fetch(`/api/chats?${params.toString()}`);
      const data = await res.json();
      const loaded: ChatSession[] = Array.isArray(data.chats) ? data.chats : [];
      if (loaded.length > 0) {
        setChats(loaded);
        setCurrentChatId(loaded[loaded.length - 1].chat_id);
      } else {
        const fresh = createBlankChat(email);
        setChats([fresh]);
        setCurrentChatId(fresh.chat_id);
      }
    } catch {
      const fresh = createBlankChat(email);
      setChats([fresh]);
      setCurrentChatId(fresh.chat_id);
    }
  }, []);

  useEffect(() => {
    if (user?.email) {
      void hydrateUserChats(user.email);
    }
  }, [user?.email, hydrateUserChats]);

  const handleLogin = (profile: UserProfile) => {
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(profile));
    setUser(profile);
    setActivePage("home");
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_USER_KEY);
    setUser(null);
    setChats([]);
    setCurrentChatId("");
    setActivePage("home");
  };

  const handleNewChat = () => {
    if (!user) return;
    const active = chats.find((c) => c.chat_id === currentChatId);
    if (active && active.messages.length === 0) return;
    const fresh = createBlankChat(user.email);
    setChats((prev) => [...prev, fresh]);
    setCurrentChatId(fresh.chat_id);
  };

  const handleQuickAskFromHome = (promptText: string) => {
    setPendingPrompt(promptText);
    setActivePage("ai");
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!user) return;
    const params = new URLSearchParams({ email: user.email });
    await fetch(`/api/chats/${chatId}?${params.toString()}`, {
      method: "DELETE",
    }).catch(() => {});

    setChats((prev) => {
      const remaining = prev.filter((c) => c.chat_id !== chatId);
      if (remaining.length === 0) {
        const fresh = createBlankChat(user.email);
        setCurrentChatId(fresh.chat_id);
        return [fresh];
      }
      if (chatId === currentChatId) {
        setCurrentChatId(remaining[remaining.length - 1].chat_id);
      }
      return remaining;
    });
  };

  const handleClearAllChats = async () => {
    if (!user) return;
    const params = new URLSearchParams({ email: user.email });
    await fetch(`/api/chats?${params.toString()}`, {
      method: "DELETE",
    }).catch(() => {});

    const fresh = createBlankChat(user.email);
    setChats([fresh]);
    setCurrentChatId(fresh.chat_id);
  };

  const handleUpdateChat = useCallback(
    (chatId: string, updater: (chat: ChatSession) => ChatSession) => {
      setChats((prev) =>
        prev.map((c) => (c.chat_id === chatId ? updater(c) : c))
      );
    },
    []
  );

  const globalOverlays = (
    <>
      <TacticalPointerOverlay
        customCursorEnabled={theme.customCursor}
        glitchEnabled={theme.glitchEffects}
        backgroundPattern={theme.backgroundPattern}
        backgroundIntensity={theme.backgroundIntensity}
        parallaxEnabled={theme.parallaxEnabled}
      />
      <ThemeCustomizerDrawer
        open={themeDrawerOpen}
        onClose={() => setThemeDrawerOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
      />
    </>
  );

  if (!user) {
    return (
      <>
        {globalOverlays}
        <LoginGate
          onLogin={handleLogin}
          onOpenTheme={() => setThemeDrawerOpen(true)}
        />
      </>
    );
  }

  const currentChat =
    chats.find((c) => c.chat_id === currentChatId) ||
    chats[chats.length - 1] ||
    createBlankChat(user.email);

  const modeMeta =
    activePage === "home"
      ? { label: "Home" }
      : activePage === "ai"
        ? { label: "AI Study Agent" }
        : activePage === "deadlines"
          ? { label: "Deadlines & Schedule" }
          : { label: "Campus Community" };

  const secTag =
    selectedSection !== "Auto-detect" ? `Section ${selectedSection}` : "Auto section";

  return (
    <div className="h-screen w-screen overflow-hidden flex swiss-grid-canvas text-[var(--ink-primary)]">
      {globalOverlays}

      <div className="relative z-10 flex w-full h-full overflow-hidden">
        <Sidebar
          user={user}
          activePage={activePage}
          onSelectPage={setActivePage}
          selectedSection={selectedSection}
          onSelectSection={handleSelectSection}
          meta={meta}
          chats={chats}
          currentChatId={currentChat.chat_id}
          onSelectChat={setCurrentChatId}
          onNewChat={handleNewChat}
          onDeleteChat={(id) => void handleDeleteChat(id)}
          onClearAllChats={() => void handleClearAllChats()}
          onOpenTheme={() => setThemeDrawerOpen(true)}
          onLogout={handleLogout}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Mobile Header */}
          <header className="md:hidden flex items-center justify-between px-4 py-3 bg-[var(--surface-rail)] backdrop-blur-md border-b border-[var(--hairline-default)] shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="text-[var(--ink-primary)] hover:text-[var(--accent-hazard)] flex items-center gap-2 text-sm font-medium cursor-pointer py-0.5 transition-colors"
            >
              <Menu size={18} />
              <span>Menu</span>
            </button>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                {secTag}
              </span>
              <button
                type="button"
                onClick={() => setThemeDrawerOpen(true)}
                className="p-2 rounded-lg border border-[var(--hairline-default)] bg-[var(--surface-panel)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                aria-label="Customize appearance"
              >
                <Palette size={15} />
              </button>
            </div>
          </header>

          {/* Sleek Top Workspace Bar */}
          <div className="shrink-0 bg-[var(--surface-rail)] backdrop-blur-md border-b border-[var(--hairline-default)] px-4 sm:px-8">
            <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-6 py-3">
              <div className="flex items-center gap-2.5 min-w-0 text-sm">
                <span className="text-[var(--ink-muted)] hidden sm:inline whitespace-nowrap">
                  BIET Helpdesk
                </span>
                <span className="text-[var(--hairline-strong)] hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-display font-semibold text-[var(--ink-primary)] truncate">
                  {modeMeta.label}
                </span>
              </div>

              <div className="flex items-center gap-3.5 text-xs text-[var(--ink-muted)] whitespace-nowrap shrink-0">
                <span className="text-[var(--ink-secondary)] font-medium">{secTag}</span>
                <span className="opacity-35 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[0.72rem] tabular-data hidden sm:inline">
                  {hudTime}
                </span>
                <button
                  type="button"
                  onClick={() => setThemeDrawerOpen(true)}
                  className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--hairline-default)] bg-[var(--surface-panel)] hover:border-[var(--hairline-strong)] hover:bg-[var(--surface-elevated)] text-[var(--ink-primary)] text-xs font-medium transition-colors cursor-pointer"
                  title="Customize appearance"
                >
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: theme.accentPrimary }}
                  />
                  <span>Appearance</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Viewport Container */}
          <div
            key={activePage}
            className="flex-1 flex flex-col min-h-0 w-full max-w-[1120px] mx-auto px-4 sm:px-8 pt-6 pb-3 overflow-hidden reveal-down"
          >
            {activePage === "home" && (
              <HomePage
                user={user}
                meta={meta}
                selectedSection={selectedSection}
                onSelectSection={handleSelectSection}
                chats={chats}
                onNavigate={setActivePage}
                onQuickAsk={handleQuickAskFromHome}
                onOpenTheme={() => setThemeDrawerOpen(true)}
              />
            )}

            {activePage === "ai" && (
              <AiAgentPage
                user={user}
                selectedSection={selectedSection}
                currentChat={currentChat}
                onUpdateChat={handleUpdateChat}
                pendingPrompt={pendingPrompt}
                onConsumePendingPrompt={() => setPendingPrompt(null)}
              />
            )}

            {activePage === "deadlines" && (
              <DeadlinesPage
                user={user}
                selectedSection={selectedSection}
                sections={meta.sections}
              />
            )}

            {activePage === "community" && (
              <CommunityPage
                user={user}
                selectedSection={selectedSection}
                channels={meta.channels}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
