import React, { useCallback, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import type { ActivePage, AppMeta, ChatSession, UserProfile } from "./types";
import { formatIstHudClock, formatIstShortDateTime } from "./utils";
import { LoginGate } from "./components/LoginGate";
import { Sidebar } from "./components/Sidebar";
import { AiAgentPage } from "./components/AiAgentPage";
import { DeadlinesPage } from "./components/DeadlinesPage";
import { CommunityPage } from "./components/CommunityPage";
import { CoordinateRuler } from "./components/TacticalPrimitives";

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

  const [activePage, setActivePage] = useState<ActivePage>("ai");
  const [selectedSection, setSelectedSection] = useState<string>(() => {
    return localStorage.getItem(STORAGE_SECTION_KEY) || "Auto-detect";
  });
  const [meta, setMeta] = useState<AppMeta>(DEFAULT_META);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string>("");
  const [hudTime, setHudTime] = useState<string>(() => formatIstHudClock());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_USER_KEY);
    setUser(null);
    setChats([]);
    setCurrentChatId("");
    setActivePage("ai");
  };

  const handleNewChat = () => {
    if (!user) return;
    const active = chats.find((c) => c.chat_id === currentChatId);
    if (active && active.messages.length === 0) return;
    const fresh = createBlankChat(user.email);
    setChats((prev) => [...prev, fresh]);
    setCurrentChatId(fresh.chat_id);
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

  if (!user) {
    return <LoginGate onLogin={handleLogin} />;
  }

  const currentChat =
    chats.find((c) => c.chat_id === currentChatId) ||
    chats[chats.length - 1] ||
    createBlankChat(user.email);

  const modeMeta =
    activePage === "ai"
      ? { index: "01", label: "AI AGENT", coord: "MOD.01" }
      : activePage === "deadlines"
        ? { index: "02", label: "DEADLINE GRID", coord: "MOD.02" }
        : { index: "03", label: "COMMS FEED", coord: "MOD.03" };

  const secTag =
    selectedSection !== "Auto-detect" ? `SEC.${selectedSection}` : "SEC.AUTO";

  return (
    <div className="h-screen w-screen overflow-hidden flex swiss-grid-canvas text-[#F5F5F2]">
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
        onLogout={handleLogout}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Tactical Header */}
        <header className="md:hidden flex items-center justify-between px-4 py-2.5 bg-[#101217] border-b border-[rgba(245,245,242,0.14)] shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="text-[#F5F5F2] hover:text-[#F5E027] flex items-center gap-2 font-tech text-[0.72rem] cursor-pointer py-1"
          >
            <Menu size={17} />
            <span>NAVIGATION</span>
          </button>
          <span className="font-tech text-[0.68rem] text-[#F5E027]">{secTag}</span>
        </header>

        {/* Top Swiss Telemetry Bar */}
        <div className="shrink-0 bg-[#101217] border-b border-[rgba(245,245,242,0.14)] px-4 sm:px-8">
          <div className="max-w-[1120px] mx-auto">
            <CoordinateRuler
              codeLeft={`BIET // ${modeMeta.coord}`}
              codeRight={meta.semester.toUpperCase()}
            />
            <div className="flex items-center justify-between gap-4 py-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="hud-pulse-dot shrink-0" aria-hidden="true" />
                <span className="font-tech text-[0.72rem] text-[#F5E027] whitespace-nowrap">
                  {modeMeta.index} //
                </span>
                <span className="font-tech text-[0.72rem] text-[#F5F5F2] truncate">
                  {modeMeta.label}
                </span>
              </div>

              <div className="flex items-center gap-3 font-tech text-[0.68rem] text-[#7C8494] whitespace-nowrap shrink-0">
                <span className="text-[#CCFF00]">{secTag}</span>
                <span className="opacity-30" aria-hidden="true">
                  /
                </span>
                <span className="hidden sm:inline">{hudTime}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Viewport Container */}
        <div
          key={activePage}
          className="flex-1 flex flex-col min-h-0 w-full max-w-[1120px] mx-auto px-4 sm:px-8 pt-5 pb-3 overflow-hidden reveal-down"
        >
          {activePage === "ai" && (
            <AiAgentPage
              user={user}
              selectedSection={selectedSection}
              currentChat={currentChat}
              onUpdateChat={handleUpdateChat}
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
  );
}
