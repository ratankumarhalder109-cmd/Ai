import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { AppLanguage, TranslationStrings } from '../i18n/translations';
import { MemoryItem } from '../types/assistant';

export interface StreamChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: number;
  messages: StreamChatMessage[];
}

interface ChatScreenProps {
  t: TranslationStrings;
  language: AppLanguage;
  onToggleLanguage: (lang: AppLanguage) => void;
  memories: MemoryItem[];
  customGeminiApiKey: string;
  initialPrompt?: string | null;
  onConsumedInitialPrompt?: () => void;
}

const CHAT_THREADS_STORAGE_KEY = 'ai_yesmin_chat_threads_v1';

function loadThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(CHAT_THREADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  t,
  language,
  onToggleLanguage,
  memories,
  customGeminiApiKey,
  initialPrompt,
  onConsumedInitialPrompt,
}) => {
  const [threads, setThreads] = useState<ChatThread[]>(() => loadThreads());
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    const existing = loadThreads();
    return existing[0]?.id ?? null;
  });
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeThread = threads.find((th) => th.id === activeThreadId) ?? null;

  useEffect(() => {
    localStorage.setItem(CHAT_THREADS_STORAGE_KEY, JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, streaming]);

  const sendMessageStream = async (promptText: string, replaceThreadMessages?: StreamChatMessage[]) => {
    const clean = promptText.trim();
    if (!clean || streaming) return;

    setErrorMsg('');
    if (!navigator.onLine) {
      setErrorMsg(
        language === 'bn'
          ? 'ইন্টারনেট সংযোগ পরীক্ষা করুন।'
          : 'No internet connection. Please check your network and retry.'
      );
      return;
    }

    let targetThreadId = activeThreadId;
    const userMsg: StreamChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    };
    const assistantMsgId = `a_${Date.now() + 1}`;
    const assistantPlaceholder: StreamChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: Date.now(),
    };

    const baseMessages =
      replaceThreadMessages ?? (activeThread ? activeThread.messages : []);

    if (!targetThreadId) {
      targetThreadId = `thread_${Date.now()}`;
      const newThread: ChatThread = {
        id: targetThreadId,
        title: clean.slice(0, 42),
        updatedAt: Date.now(),
        messages: [userMsg, assistantPlaceholder],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(targetThreadId);
    } else {
      setThreads((prev) =>
        prev.map((th) =>
          th.id === targetThreadId
            ? {
                ...th,
                title: th.messages.length === 0 ? clean.slice(0, 42) : th.title,
                updatedAt: Date.now(),
                messages: [...baseMessages, userMsg, assistantPlaceholder],
              }
            : th
        )
      );
    }

    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          history: baseMessages.map((m) => ({ role: m.role, text: m.text })),
          language,
          memories,
          customGeminiApiKey,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to connect to AI backend.');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith('data:')) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          const payload = JSON.parse(payloadStr) as {
            text?: string;
            done?: boolean;
            error?: string;
          };

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.text) {
            setThreads((prev) =>
              prev.map((th) =>
                th.id === targetThreadId
                  ? {
                      ...th,
                      messages: th.messages.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, text: m.text + payload.text }
                          : m
                      ),
                    }
                  : th
              )
            );
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        const msg = err instanceof Error ? err.message : 'Streaming failed.';
        setErrorMsg(msg);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      sendMessageStream(initialPrompt);
      onConsumedInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const handleNewChat = () => {
    abortRef.current?.abort();
    const id = `thread_${Date.now()}`;
    const newThread: ChatThread = {
      id,
      title: language === 'bn' ? 'নতুন কথোপকথন' : 'New Conversation',
      updatedAt: Date.now(),
      messages: [],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(id);
    setShowHistoryMobile(false);
    setErrorMsg('');
  };

  const handleRegenerate = () => {
    if (!activeThread || activeThread.messages.length === 0 || streaming) return;
    const msgs = [...activeThread.messages];
    const lastUserIdx = [...msgs].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualUserIdx = msgs.length - 1 - lastUserIdx;
    const lastUserPrompt = msgs[actualUserIdx].text;
    const truncated = msgs.slice(0, actualUserIdx);
    sendMessageStream(lastUserPrompt, truncated);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'AI Yesmin AI', text });
        return;
      } catch {
        // user cancelled or unavailable
      }
    }
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="max-w-6xl mx-auto w-full flex-1 grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4 min-h-[580px]">
      {/* History Sidebar */}
      <aside
        className={`${
          showHistoryMobile ? 'flex' : 'hidden lg:flex'
        } flex-col rounded-2xl border border-slate-800/90 bg-[#0A1124] p-3 space-y-3 max-h-[680px]`}
      >
        <button
          type="button"
          onClick={handleNewChat}
          className="min-h-[44px] w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t.chat.newChat}</span>
        </button>

        <div className="flex-1 overflow-y-auto space-y-1.5">
          {threads.length === 0 ? (
            <p className="text-xs text-slate-500 px-2 py-6 text-center">
              {t.chat.history} empty
            </p>
          ) : (
            threads.map((th) => (
              <div
                key={th.id}
                className={`group flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs transition-colors ${
                  th.id === activeThreadId
                    ? 'bg-sky-500/15 text-sky-200 border border-sky-500/30'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveThreadId(th.id);
                    setShowHistoryMobile(false);
                  }}
                  className="flex-1 text-left truncate min-h-[28px]"
                >
                  {th.title}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = threads.filter((x) => x.id !== th.id);
                    setThreads(remaining);
                    if (activeThreadId === th.id) {
                      setActiveThreadId(remaining[0]?.id ?? null);
                    }
                  }}
                  aria-label="Delete chat thread"
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Streaming Chat Area */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0A1124] flex flex-col max-h-[680px]">
        {/* Top Chat Toolbar */}
        <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistoryMobile((v) => !v)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300"
              aria-label="Toggle history"
            >
              <History className="w-4 h-4" />
            </button>
            <h2 className="font-display text-base font-semibold text-white">
              {t.chat.title}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050917] border border-slate-800">
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                language === 'en'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('bn')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                language === 'bn'
                  ? 'bg-purple-500/25 text-purple-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-4">
              <p className="font-display text-lg font-semibold text-slate-100">
                {t.chat.emptyTitle}
              </p>
              <p className="text-sm text-slate-400 mt-1.5 max-w-md">
                {t.chat.emptySubtitle}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  'Explain quantum computing simply',
                  'বাংলায় একটি সুন্দর প্রেরণাদায়ক অনুচ্ছেদ লিখুন',
                  'Help me plan an Android app launch checklist',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => sendMessageStream(sample)}
                    className="px-3.5 py-2 text-xs rounded-xl border border-slate-700/80 bg-[#050917] text-slate-200 hover:border-sky-400/60 transition-colors min-h-[40px]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread.messages.map((msg, index) => {
              const isLastAssistant =
                msg.role === 'assistant' && index === activeThread.messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-sky-950/60 to-purple-950/50 border-sky-500/35 text-slate-100'
                        : 'bg-[#050917] border-slate-800 text-slate-100'
                    }`}
                  >
                    {msg.text ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-sky-300">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Streaming...</span>
                      </div>
                    )}

                    {msg.role === 'assistant' && msg.text && (
                      <div className="mt-3 pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="flex items-center gap-1 hover:text-sky-300 transition-colors min-h-[32px]"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === msg.id ? t.chat.copied : t.chat.copy}</span>
                        </button>

                        {isLastAssistant && !streaming && (
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            className="flex items-center gap-1 hover:text-purple-300 transition-colors min-h-[32px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{t.chat.regenerate}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleShare(msg.text)}
                          className="flex items-center gap-1 hover:text-amber-300 transition-colors min-h-[32px]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{t.chat.share}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {errorMsg && (
          <div className="mx-4 mb-2 p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 flex items-center justify-between gap-3 text-xs text-rose-200">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={handleRegenerate}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 font-medium shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Composer */}
        <div className="p-4 border-t border-slate-800/80 space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              const val = input;
              setInput('');
              sendMessageStream(val);
            }}
            className="flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chat.placeholder}
              className="flex-1 min-h-[46px] px-4 py-2.5 text-sm rounded-2xl border border-slate-700 bg-[#050917] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || streaming}
              className="min-h-[46px] px-5 py-2.5 text-sm font-semibold rounded-2xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 disabled:opacity-40 transition-all flex items-center gap-2 shrink-0"
            >
              {streaming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{t.chat.send}</span>
            </button>
          </form>
          <p className="text-[11px] text-slate-500 text-center">
            {t.chat.safeguardNote}
          </p>
        </div>
      </section>
    </div>
  );
};
