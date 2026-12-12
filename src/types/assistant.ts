export type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type ActionCategory =
  | 'CHAT'
  | 'OPEN_APP'
  | 'CALL_CONTACT'
  | 'SEND_MESSAGE'
  | 'PLAY_YOUTUBE'
  | 'CAMERA'
  | 'IMAGE_ANALYSIS'
  | 'MEMORY'
  | 'SETTINGS'
  | 'SYSTEM_ACTION';

export type MemoryCategory = 'Preference' | 'Relationship' | 'Task' | 'Fact';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  content: string;
  createdAt: number;
}

export interface ContactEntry {
  id: string;
  name: string;
  phone: string;
  relation?: string;
}

export interface ElevenLabsSettings {
  apiKey: string;
  voiceId: string;
  browserFallbackEnabled: boolean;
}

export interface GeminiSettings {
  customApiKey: string;
}

export interface PendingConfirmation {
  id: string;
  actionCategory: 'CALL_CONTACT' | 'SEND_MESSAGE';
  contactName: string;
  phoneNumber?: string;
  messageText?: string;
  summary: string;
}

export interface ExecutedActionInfo {
  category: ActionCategory;
  label: string;
  detail: string;
  status: 'executed' | 'awaiting_confirmation' | 'cancelled' | 'restricted';
  externalUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: number;
  action?: ExecutedActionInfo;
  imagePreview?: string;
}

export interface AssistantApiResponse {
  reply: string;
  actionCategory: ActionCategory;
  appName?: string;
  contactName?: string;
  phoneNumber?: string;
  messageText?: string;
  youtubeQuery?: string;
  requiresConfirmation?: boolean;
  confirmationDecision?: 'CONFIRMED' | 'CANCELLED' | 'NONE';
  memoryFact?: string;
  memoryCategory?: MemoryCategory;
}
