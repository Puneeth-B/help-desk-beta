export type ActivePage = "home" | "ai" | "deadlines" | "community";

export type BackgroundPatternId =
  | "classic-grid"
  | "endfield-topo"
  | "marathon-isometric"
  | "radar-polar"
  | "circuit-traces"
  | "clean-matte";

export type BackgroundIntensity = "low" | "med" | "high";

export type FontProfileId =
  | "endfield-neo"
  | "marathon-swiss"
  | "cyber-vector"
  | "terminal-mono";

export interface UserProfile {
  name: string;
  email: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  audioBase64?: string;
  audioMimeType?: string;
}

export interface ChatSession {
  chat_id: string;
  user_email: string;
  title: string;
  created_at: string;
  updated_at?: string;
  messages: ChatMessage[];
}

export interface DeadlineItem {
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

export interface CommunityMessage {
  id: number;
  channel: string;
  user_email: string;
  author_name: string;
  section: string;
  content: string;
  created_at: string;
}

export interface AppMeta {
  campusTopicCount: number;
  sectionCount: number;
  sections: string[];
  channels: string[];
  institute: string;
  semester: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  tag: string;
  mode: "dark" | "light";
  surfaceBase: string;
  surfacePanel: string;
  surfaceElevated: string;
  surfaceInset: string;
  surfaceRail: string;
  accentPrimary: string;
  accentSecondary: string;
  accentSignal: string;
}

export interface ThemeConfig {
  presetId: string;
  mode: "dark" | "light";
  surfaceBase: string;
  surfacePanel: string;
  surfaceElevated: string;
  surfaceInset: string;
  surfaceRail: string;
  accentPrimary: string;
  accentSecondary: string;
  accentSignal: string;
  customCursor: boolean;
  glitchEffects: boolean;
  backgroundPattern: BackgroundPatternId;
  backgroundIntensity: BackgroundIntensity;
  fontProfile: FontProfileId;
  windowOpacity: number;
  parallaxEnabled: boolean;
}
