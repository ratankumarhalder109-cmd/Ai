import {
  ContactEntry,
  ElevenLabsSettings,
  GeminiSettings,
  MemoryItem,
} from '../types/assistant';

// Separate local storage keys so Gemini and ElevenLabs credentials remain isolated.
const ELEVENLABS_STORAGE_KEY = 'yesmin_elevenlabs_credentials_v1';
const GEMINI_STORAGE_KEY = 'yesmin_gemini_credentials_v1';
const MEMORY_STORAGE_KEY = 'yesmin_memory_store_v1';
const MEMORY_ENABLED_KEY = 'yesmin_memory_enabled_v1';
const CONTACTS_STORAGE_KEY = 'yesmin_contacts_directory_v1';

export const DEFAULT_ELEVENLABS_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (Calm & Clear)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Warm Conversational)' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (Balanced Neutral)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (Deep Assistant)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (Dynamic Articulation)' },
];

const DEFAULT_CONTACTS: ContactEntry[] = [
  { id: 'c1', name: 'Mummy', phone: '+919876543210', relation: 'Mother' },
  { id: 'c2', name: 'Papa', phone: '+919876543211', relation: 'Father' },
  { id: 'c3', name: 'Rahul', phone: '+919876543212', relation: 'Friend' },
];

export const SettingsRepository = {
  getElevenLabsSettings(): ElevenLabsSettings {
    try {
      const raw = localStorage.getItem(ELEVENLABS_STORAGE_KEY);
      if (!raw) {
        return {
          apiKey: '',
          voiceId: DEFAULT_ELEVENLABS_VOICES[0].id,
          browserFallbackEnabled: false,
        };
      }
      const parsed = JSON.parse(raw) as Partial<ElevenLabsSettings>;
      return {
        apiKey: parsed.apiKey ?? '',
        voiceId: parsed.voiceId || DEFAULT_ELEVENLABS_VOICES[0].id,
        browserFallbackEnabled: Boolean(parsed.browserFallbackEnabled),
      };
    } catch {
      return {
        apiKey: '',
        voiceId: DEFAULT_ELEVENLABS_VOICES[0].id,
        browserFallbackEnabled: false,
      };
    }
  },

  saveElevenLabsSettings(settings: ElevenLabsSettings): void {
    localStorage.setItem(ELEVENLABS_STORAGE_KEY, JSON.stringify(settings));
  },

  getGeminiSettings(): GeminiSettings {
    try {
      const raw = localStorage.getItem(GEMINI_STORAGE_KEY);
      if (!raw) return { customApiKey: '' };
      const parsed = JSON.parse(raw) as Partial<GeminiSettings>;
      return { customApiKey: parsed.customApiKey ?? '' };
    } catch {
      return { customApiKey: '' };
    }
  },

  saveGeminiSettings(settings: GeminiSettings): void {
    localStorage.setItem(GEMINI_STORAGE_KEY, JSON.stringify(settings));
  },
};

export const MemoryRepository = {
  isEnabled(): boolean {
    try {
      const val = localStorage.getItem(MEMORY_ENABLED_KEY);
      return val === null ? true : val === 'true';
    } catch {
      return true;
    }
  },

  setEnabled(enabled: boolean): void {
    localStorage.setItem(MEMORY_ENABLED_KEY, String(enabled));
  },

  getAll(): MemoryItem[] {
    try {
      const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  add(item: Omit<MemoryItem, 'id' | 'createdAt'>): MemoryItem[] {
    const existing = this.getAll();
    const normalized = item.content.trim().toLowerCase();
    if (existing.some((m) => m.content.trim().toLowerCase() === normalized)) {
      return existing;
    }
    const next: MemoryItem[] = [
      {
        id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        category: item.category,
        content: item.content.trim(),
        createdAt: Date.now(),
      },
      ...existing,
    ];
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
    return next;
  },

  remove(id: string): MemoryItem[] {
    const next = this.getAll().filter((m) => m.id !== id);
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
    return next;
  },

  clear(): MemoryItem[] {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify([]));
    return [];
  },
};

export const ContactsRepository = {
  getAll(): ContactEntry[] {
    try {
      const raw = localStorage.getItem(CONTACTS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(DEFAULT_CONTACTS));
        return DEFAULT_CONTACTS;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_CONTACTS;
    } catch {
      return DEFAULT_CONTACTS;
    }
  },

  saveAll(contacts: ContactEntry[]): void {
    localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
  },

  findByName(query: string): ContactEntry | undefined {
    const q = query.trim().toLowerCase();
    if (!q) return undefined;
    return this.getAll().find(
      (c) =>
        c.name.toLowerCase() === q ||
        c.name.toLowerCase().includes(q) ||
        (c.relation && c.relation.toLowerCase() === q)
    );
  },
};
