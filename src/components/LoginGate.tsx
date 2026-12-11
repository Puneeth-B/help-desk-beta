import React, { useState } from "react";
import { ArrowRight, Palette } from "lucide-react";
import type { UserProfile } from "../types";

interface LoginGateProps {
  onLogin: (user: UserProfile) => void;
  onOpenTheme: () => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onLogin, onOpenTheme }) => {
  const [name, setName] = useState("BIET Student");
  const [email, setEmail] = useState("student@bietdvg.edu");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid student email address.");
      return;
    }
    const trimmedName = name.trim() || trimmedEmail.split("@")[0];
    setError("");
    onLogin({ name: trimmedName, email: trimmedEmail });
  };

  return (
    <div className="min-h-screen swiss-grid-canvas flex flex-col justify-between p-4 sm:p-8 text-[var(--ink-primary)]">
      <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-4">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          BIET Davangere · I Semester B.E.
        </span>
        <button
          type="button"
          onClick={onOpenTheme}
          className="btn-tactical btn-tactical-ghost py-1.5 px-3"
        >
          <Palette size={13} />
          <span>Appearance</span>
        </button>
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Sleek Welcome Panel */}
        <div className="lg:col-span-7 endfield-hero-frame p-7 sm:p-9 flex flex-col justify-between reveal-down stagger-1">
          <div>
            <div className="text-xs font-medium text-[var(--accent-hazard)] mb-3">
              Student Workspace
            </div>

            <h1 className="font-scifi text-2xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-[1.15] m-0 mb-4">
              Campus Helpdesk &amp; Study Agent
            </h1>

            <p className="text-sm sm:text-[0.95rem] text-[var(--ink-secondary)] leading-relaxed max-w-md m-0">
              Sign in with your student credentials to sync AI study sessions, check
              verified section timetables and deadlines, and join campus channels.
            </p>
          </div>

          <div className="mt-10 pt-4 border-t border-[var(--hairline-subtle)] flex items-center gap-3 text-xs text-[var(--ink-muted)] tabular-data">
            <span>21 sections indexed</span>
            <span aria-hidden="true">·</span>
            <span>7 campus topics</span>
            <span aria-hidden="true">·</span>
            <span>2026–27</span>
          </div>
        </div>

        {/* Right: Clean Sign-In Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 sleek-panel p-6 sm:p-7 flex flex-col justify-between gap-6 reveal-down stagger-2"
        >
          <div className="space-y-4">
            <div className="pb-3 border-b border-[var(--hairline-subtle)]">
              <div className="text-sm font-semibold text-[var(--ink-primary)]">
                Student sign in
              </div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                Stored locally for this browser session
              </div>
            </div>

            <div>
              <label
                htmlFor="login-operator-name"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                Your name
              </label>
              <input
                id="login-operator-name"
                name="name"
                type="text"
                className="tactical-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Arjun Kumar"
              />
            </div>

            <div>
              <label
                htmlFor="login-student-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                Student email
              </label>
              <input
                id="login-student-email"
                name="email"
                type="email"
                className="tactical-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@bietdvg.edu"
                required
              />
            </div>

            {error && (
              <div className="text-xs text-[var(--accent-danger)] border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-tactical btn-tactical-primary w-full py-2.5 px-4 justify-between"
          >
            <span>Sign in &amp; enter</span>
            <ArrowRight size={15} />
          </button>
        </form>
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between text-xs text-[var(--ink-muted)]">
        <span>Bapuji Institute of Engineering &amp; Technology</span>
        <span className="font-mono tabular-data">IST +05:30</span>
      </div>
    </div>
  );
};
