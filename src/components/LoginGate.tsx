import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { UserProfile } from "../types";
import { CoordinateRuler, CornerCrosshairs } from "./TacticalPrimitives";

interface LoginGateProps {
  onLogin: (user: UserProfile) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onLogin }) => {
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
    <div className="min-h-screen swiss-grid-canvas flex flex-col justify-between p-4 sm:p-8 text-[#F5F5F2]">
      <div className="w-full max-w-4xl mx-auto">
        <CoordinateRuler codeLeft="BIET.DAVANGERE // TERMINAL" codeRight="AUTH.GATE" />
      </div>

      <div className="w-full max-w-4xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Endfield Chamfered Identity Block */}
        <div className="lg:col-span-7 relative endfield-hero-frame p-6 sm:p-8 flex flex-col justify-between reveal-down stagger-1">
          <CornerCrosshairs />

          <div>
            <div className="flex items-center gap-2 font-tech text-[0.68rem] text-[#F5E027] mb-3">
              <span className="hud-pulse-dot" aria-hidden="true" />
              <span>00 // AUTHENTICATION REQUIRED</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F5F2] leading-[1.08] m-0 mb-4 uppercase">
              Campus Helpdesk &amp; Study Agent
            </h1>

            <p className="text-sm sm:text-[0.94rem] text-[#B8BDC7] leading-relaxed max-w-md m-0">
              Sign in with your student credentials to sync AI study sessions, track
              section timetables and deadlines, and access campus channels.
            </p>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between font-tech text-[0.64rem] text-[#7C8494] mb-2.5">
              <span>21 SECTIONS INDEXED</span>
              <span>I-SEM 2026-27</span>
            </div>
            <div className="hazard-strip" />
          </div>
        </div>

        {/* Right: Sharp Swiss Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 relative bg-[#15171C] border border-[rgba(245,245,242,0.16)] p-6 flex flex-col justify-between gap-5 reveal-down stagger-2"
        >
          <CornerCrosshairs />

          <div className="space-y-4">
            <div className="pb-3 border-b border-[rgba(245,245,242,0.1)] flex items-center justify-between">
              <span className="font-tech text-[0.68rem] text-[#F5F5F2]">
                OPERATOR CREDENTIALS
              </span>
              <span className="font-tech text-[0.62rem] text-[#CCFF00]">
                LOCAL SYNC
              </span>
            </div>

            <div>
              <label
                htmlFor="login-operator-name"
                className="block font-tech text-[0.66rem] text-[#7C8494] mb-1.5"
              >
                Operator Name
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
                className="block font-tech text-[0.66rem] text-[#7C8494] mb-1.5"
              >
                Student Email *
              </label>
              <input
                id="login-student-email"
                name="email"
                type="email"
                className="tactical-field font-mono text-xs"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@bietdvg.edu"
                required
              />
            </div>

            {error && (
              <div className="font-mono text-xs text-[#FF2E4C] border border-[#FF2E4C]/50 bg-[#FF2E4C]/10 px-3 py-2">
                {error}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-tactical btn-tactical-primary w-full py-3 px-4 justify-between"
          >
            <span>Sign In &amp; Enter</span>
            <ArrowRight size={15} />
          </button>
        </form>
      </div>

      <div className="w-full max-w-4xl mx-auto">
        <CoordinateRuler codeLeft="SYS.READY" codeRight="IST +05:30" />
      </div>
    </div>
  );
};
