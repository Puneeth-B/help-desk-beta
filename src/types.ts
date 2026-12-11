export type ActivePage = "ai" | "deadlines" | "community";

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
