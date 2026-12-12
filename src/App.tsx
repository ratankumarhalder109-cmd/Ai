import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  ExternalLink,
  Home,
  Layers,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Square,
  User,
  XCircle,
} from 'lucide-react';
import { AndroidProjectPanel } from './components/AndroidProjectPanel';
import { ChatScreen } from './components/ChatScreen';
import { HomeFeatureRoute, HomeScreen } from './components/HomeScreen';
import { ImageGeneratorScreen } from './components/ImageGeneratorScreen';
import { MemoryPanel } from './components/MemoryPanel';
import { PdfToolsScreen } from './components/PdfToolsScreen';
import { PhotoEditorScreen } from './components/PhotoEditorScreen';
import { PremiumScreen } from './components/PremiumScreen';
import {
  ProfileSettingsScreen,
  UserAccountProfile,
} from './components/ProfileSettingsScreen';
import { SplashScreen } from './components/SplashScreen';
import { ToolsHubScreen, ToolSubView } from './components/ToolsHubScreen';
import { VisionPanel } from './components/VisionPanel';
import { YesminCoreVisualizer } from './components/YesminCoreVisualizer';
import { YesminStarLogo } from './components/YesminStarLogo';
import { AppLanguage, TRANSLATIONS } from './i18n/translations';
import { resolveCommandAction } from './services/commandExecutor';
import {
  ContactsRepository,
  MemoryRepository,
  SettingsRepository,
} from './services/storage';
import {
  AssistantApiResponse,
  AssistantState,
  ChatMessage,
  ContactEntry,
  ElevenLabsSettings,
  GeminiSettings,
  MemoryCategory,
  MemoryItem,
  PendingConfirmation,
} from './types/assistant';

type MainTab = 'home' | 'chat' | 'tools' | 'premium' | 'profile';

const LANGUAGE_STORAGE_KEY = 'ai_yesmin_language_v1';
const ACCOUNT_STORAGE_KEY = 'ai_yesmin_account_v1';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const SAMPLE_VOICE_PROMPTS = [
  'Hello Yesmin, how can you help me?',
  'YESMIN, YouTube par Arijit Singh ka gana chalao',
  'Mummy ko call karo',
  'Rahul ko WhatsApp par message karo ki main 10 minute mein aa raha hoon',
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [toolView, setToolView] = useState<ToolSubView>('hub');
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);

  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  });

  const [account, setAccount] = useState<UserAccountProfile>(() => {
    try {
      const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      if (!raw) return { signedIn: false, name: 'Explorer', email: '' };
      return JSON.parse(raw) as UserAccountProfile;
    } catch {
      return { signedIn: false, name: 'Explorer', email: '' };
    }
  });

  const t = TRANSLATIONS[language];

  // Voice Assistant State
  const [assistantState, setAssistantState] = useState<AssistantState>('idle');
  const [continuousMode, setContinuousMode] = useState(true);
  const [liveCallMode, setLiveCallMode] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceTextInput, setVoiceTextInput] = useState('');

  const [voiceMessages, setVoiceMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_voice',
      role: 'assistant',
      text: 'AI Yesmin AI Voice Core ready. Tap Microphone to speak continuously in English, বাংলা, or Hindi.',
      timestamp: Date.now(),
    },
  ]);

  const [memories, setMemories] = useState<MemoryItem[]>(() => MemoryRepository.getAll());
  const [memoryEnabled, setMemoryEnabled] = useState<boolean>(() =>
    MemoryRepository.isEnabled()
  );
  const [contacts, setContacts] = useState<ContactEntry[]>(() =>
    ContactsRepository.getAll()
  );
  const [elevenLabs, setElevenLabs] = useState<ElevenLabsSettings>(() =>
    SettingsRepository.getElevenLabsSettings()
  );
  const [geminiSettings, setGeminiSettings] = useState<GeminiSettings>(() =>
    SettingsRepository.getGeminiSettings()
  );
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);
  const [incomingCallBanner, setIncomingCallBanner] = useState<{
    callerName: string;
    phone?: string;
    statusNote?: string;
  } | null>(null);

  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stateRef = useRef<AssistantState>('idle');
  const continuousRef = useRef<boolean>(true);
  const liveCallRef = useRef<boolean>(false);
  const activeSessionRef = useRef<boolean>(false);
  const voiceMessagesRef = useRef<ChatMessage[]>(voiceMessages);
  const pendingRef = useRef<PendingConfirmation | null>(null);
  const elevenLabsRef = useRef<ElevenLabsSettings>(elevenLabs);
  const geminiRef = useRef<GeminiSettings>(geminiSettings);
  const memoriesRef = useRef<MemoryItem[]>(memories);
  const memoryEnabledRef = useRef<boolean>(memoryEnabled);
  const contactsRef = useRef<ContactEntry[]>(contacts);
  const languageRef = useRef<AppLanguage>(language);

  useEffect(() => { stateRef.current = assistantState; }, [assistantState]);
  useEffect(() => { continuousRef.current = continuousMode; }, [continuousMode]);
  useEffect(() => { liveCallRef.current = liveCallMode; }, [liveCallMode]);
  useEffect(() => { voiceMessagesRef.current = voiceMessages; }, [voiceMessages]);
  useEffect(() => { pendingRef.current = pendingConfirmation; }, [pendingConfirmation]);
  useEffect(() => { elevenLabsRef.current = elevenLabs; }, [elevenLabs]);
  useEffect(() => { geminiRef.current = geminiSettings; }, [geminiSettings]);
  useEffect(() => { memoriesRef.current = memories; }, [memories]);
  useEffect(() => { memoryEnabledRef.current = memoryEnabled; }, [memoryEnabled]);
  useEffect(() => { contactsRef.current = contacts; }, [contacts]);
  useEffect(() => { languageRef.current = language; }, [language]);

  const voiceEndRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    voiceEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [voiceMessages]);

  const handleLanguageChange = (lang: AppLanguage) => {
    setLanguage(lang);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  };

  const handleSaveAccount = (next: UserAccountProfile) => {
    setAccount(next);
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(next));
  };

  const handleDeleteAccountData = () => {
    localStorage.removeItem('ai_yesmin_chat_threads_v1');
    localStorage.removeItem(ACCOUNT_STORAGE_KEY);
    setAccount({ signedIn: false, name: 'Explorer', email: '' });
    setMemories(MemoryRepository.clear());
  };

  const appendVoiceMessage = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    setVoiceMessages((prev) => [
      ...prev,
      {
        ...msg,
        id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      },
    ]);
  }, []);

  const stopAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const teardownMicVisualizer = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAnalyser(null);
  }, []);

  const stopListeningEngine = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null;
    }
    setInterimTranscript('');
  }, []);

  const stopEverything = useCallback(() => {
    activeSessionRef.current = false;
    setLiveCallMode(false);
    stopListeningEngine();
    stopAudioPlayback();
    teardownMicVisualizer();
    setAssistantState('idle');
  }, [stopAudioPlayback, stopListeningEngine, teardownMicVisualizer]);

  const startListeningRef = useRef<() => Promise<void>>(async () => {});

  const speakText = useCallback(
    async (text: string) => {
      stopAudioPlayback();
      setAssistantState('speaking');
      const elConfig = elevenLabsRef.current;

      const finishSpeaking = () => {
        if (activeSessionRef.current && (continuousRef.current || liveCallRef.current)) {
          startListeningRef.current();
        } else {
          setAssistantState('idle');
        }
      };

      const speakViaBrowserFallback = () => {
        if (!('speechSynthesis' in window)) {
          appendVoiceMessage({
            role: 'system',
            text: 'Sir, voice service temporarily unavailable hai.',
          });
          finishSpeaking();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = languageRef.current === 'bn' ? 'bn-BD' : 'en-US';
        utterance.rate = 1.02;
        utterance.onend = () => finishSpeaking();
        utterance.onerror = () => finishSpeaking();
        window.speechSynthesis.speak(utterance);
      };

      try {
        const ttsResp = await fetch('/api/tts/elevenlabs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceId: elConfig.voiceId,
            apiKey: elConfig.apiKey,
          }),
        });

        if (!ttsResp.ok) {
          if (elConfig.browserFallbackEnabled || !elConfig.apiKey) {
            speakViaBrowserFallback();
            return;
          }
          appendVoiceMessage({
            role: 'system',
            text: 'Sir, voice service temporarily unavailable hai.',
          });
          finishSpeaking();
          return;
        }

        const audioBlob = await ttsResp.blob();
        const url = URL.createObjectURL(audioBlob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          stopAudioPlayback();
          finishSpeaking();
        };
        audio.onerror = () => {
          stopAudioPlayback();
          finishSpeaking();
        };

        await audio.play();
      } catch {
        speakViaBrowserFallback();
      }
    },
    [appendVoiceMessage, stopAudioPlayback]
  );

  const processVoiceUtterance = useCallback(
    async (utterance: string) => {
      const clean = utterance.trim();
      if (!clean) return;

      stopListeningEngine();
      appendVoiceMessage({ role: 'user', text: clean });

      if (!navigator.onLine) {
        appendVoiceMessage({
          role: 'system',
          text: 'Internet connection check kijiye.',
        });
        setAssistantState('idle');
        return;
      }

      setAssistantState('thinking');

      try {
        const activeMemories = memoryEnabledRef.current ? memoriesRef.current : [];
        const resp = await fetch('/api/assistant/respond', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: clean,
            history: voiceMessagesRef.current
              .filter((m) => m.role === 'user' || m.role === 'assistant')
              .slice(-10)
              .map((m) => ({ role: m.role, text: m.text })),
            memories: activeMemories,
            contacts: contactsRef.current,
            customGeminiApiKey: geminiRef.current.customApiKey,
            liveCallMode: liveCallRef.current,
            language: languageRef.current,
            pendingConfirmation: pendingRef.current
              ? {
                  actionCategory: pendingRef.current.actionCategory,
                  summary: pendingRef.current.summary,
                }
              : null,
          }),
        });

        const data = (await resp.json()) as AssistantApiResponse & { error?: string };

        if (!resp.ok || data.error) {
          appendVoiceMessage({
            role: 'system',
            text: data.error || 'Sir, Gemini se response nahi aa raha.',
          });
          setAssistantState('idle');
          return;
        }

        if (memoryEnabledRef.current && data.memoryFact?.trim()) {
          setMemories(
            MemoryRepository.add({
              category: data.memoryCategory || 'Fact',
              content: data.memoryFact,
            })
          );
        }

        const execution = resolveCommandAction(
          data,
          contactsRef.current,
          pendingRef.current
        );
        setPendingConfirmation(execution.nextPendingConfirmation);

        appendVoiceMessage({
          role: 'assistant',
          text: data.reply,
          action: execution.actionInfo,
        });

        if (execution.navigateTab === 'vision') {
          setActiveTab('tools');
          setToolView('vision');
        } else if (execution.navigateTab === 'settings') {
          setActiveTab('profile');
        }

        await speakText(data.reply);
      } catch {
        appendVoiceMessage({
          role: 'system',
          text: 'Sir, Gemini se response nahi aa raha.',
        });
        setAssistantState('idle');
      }
    },
    [appendVoiceMessage, speakText, stopListeningEngine]
  );

  const initMicAnalyser = useCallback(async () => {
    if (micStreamRef.current && audioCtxRef.current) return true;
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const node = ctx.createAnalyser();
      node.fftSize = 128;
      source.connect(node);
      audioCtxRef.current = ctx;
      setAnalyser(node);
      return true;
    } catch {
      return false;
    }
  }, []);

  const startListening = useCallback(async () => {
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) {
      appendVoiceMessage({
        role: 'system',
        text: 'Browser Speech Recognition is unavailable here. Use the command input below or test in Chrome/Android.',
      });
      activeSessionRef.current = false;
      setAssistantState('idle');
      return;
    }

    const micOk = await initMicAnalyser();
    if (!micOk) {
      appendVoiceMessage({
        role: 'system',
        text: 'Microphone permission required hai.',
      });
      activeSessionRef.current = false;
      setLiveCallMode(false);
      setAssistantState('idle');
      return;
    }

    stopListeningEngine();
    activeSessionRef.current = true;
    setAssistantState('listening');

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = languageRef.current === 'bn' ? 'bn-BD' : 'en-IN';

    let finalHandled = false;

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript;
        else interim += transcript;
      }
      setInterimTranscript(interim);
      if (finalText.trim() && !finalHandled) {
        finalHandled = true;
        setInterimTranscript('');
        processVoiceUtterance(finalText);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        appendVoiceMessage({
          role: 'system',
          text: 'Microphone permission required hai.',
        });
        stopEverything();
        return;
      }
      if (
        (event.error === 'no-speech' || event.error === 'aborted') &&
        activeSessionRef.current &&
        (continuousRef.current || liveCallRef.current) &&
        stateRef.current === 'listening'
      ) {
        setTimeout(() => {
          if (activeSessionRef.current && stateRef.current === 'listening') {
            startListeningRef.current();
          }
        }, 250);
      }
    };

    recognition.onend = () => {
      if (
        !finalHandled &&
        activeSessionRef.current &&
        (continuousRef.current || liveCallRef.current) &&
        stateRef.current === 'listening'
      ) {
        setTimeout(() => {
          if (activeSessionRef.current && stateRef.current === 'listening') {
            startListeningRef.current();
          }
        }, 250);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      // ignore already started
    }
  }, [
    appendVoiceMessage,
    initMicAnalyser,
    processVoiceUtterance,
    stopEverything,
    stopListeningEngine,
  ]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  useEffect(() => () => stopEverything(), [stopEverything]);

  const handleNavigateFeature = (route: HomeFeatureRoute) => {
    if (route === 'chat') {
      setActiveTab('chat');
      return;
    }
    setActiveTab('tools');
    if (route === 'tools') setToolView('hub');
    else setToolView(route);
  };

  const handleSimulateIncomingCall = (callerName: string) => {
    const found = ContactsRepository.findByName(callerName);
    const display = found ? found.name : callerName;
    const promptText = `Sir, ${display} ka call hai. Answer karna hai?`;
    setActiveTab('tools');
    setToolView('voice');
    setIncomingCallBanner({ callerName: display, phone: found?.phone });
    appendVoiceMessage({ role: 'assistant', text: promptText });
    speakText(promptText);
  };

  const navItems: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.nav.home, icon: <Home className="w-5 h-5" /> },
    { id: 'chat', label: t.nav.chat, icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'tools', label: t.nav.tools, icon: <Layers className="w-5 h-5" /> },
    { id: 'premium', label: t.nav.premium, icon: <Crown className="w-5 h-5" /> },
    { id: 'profile', label: t.nav.profile, icon: <User className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#050917] text-slate-100 flex flex-col">
      {showSplash && (
        <SplashScreen
          tagline={t.splashTagline}
          onFinish={() => setShowSplash(false)}
        />
      )}

      {/* Desktop / Tablet Top Bar Contract (3 zones separated by gap-8) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#050917]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
          >
            <YesminStarLogo size={34} />
            <span className="font-display text-lg font-bold tracking-tight text-white">
              AI <span className="text-sky-400">Yesmin</span>{' '}
              <span className="text-amber-400">AI</span>
            </span>
          </button>

          <nav
            aria-label="Desktop Navigation"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'tools') setToolView('hub');
                }}
                className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === item.id
                    ? 'border-sky-400 text-sky-300'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 transition-all whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {t.primaryCta}
          </button>
        </div>
      </header>

      {/* Main Content Area (padded for mobile bottom navigation) */}
      <main className="flex-1 px-4 sm:px-6 py-6 pb-24 md:pb-8 flex flex-col">
        {activeTab === 'home' && (
          <HomeScreen
            t={t}
            userName={account.name}
            onQuickChat={(prompt) => {
              setPendingChatPrompt(prompt);
              setActiveTab('chat');
            }}
            onNavigateFeature={handleNavigateFeature}
          />
        )}

        {activeTab === 'chat' && (
          <ChatScreen
            t={t}
            language={language}
            onToggleLanguage={handleLanguageChange}
            memories={memoryEnabled ? memories : []}
            customGeminiApiKey={geminiSettings.customApiKey}
            initialPrompt={pendingChatPrompt}
            onConsumedInitialPrompt={() => setPendingChatPrompt(null)}
          />
        )}

        {activeTab === 'tools' && (
          <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col space-y-5">
            {toolView !== 'hub' && (
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setToolView('hub')}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl border border-slate-800 bg-[#0A1124] text-slate-300 hover:text-white min-h-[40px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>All AI Tools</span>
                </button>
              </div>
            )}

            {toolView === 'hub' && (
              <ToolsHubScreen t={t} onSelectTool={(tool) => setToolView(tool)} />
            )}

            {toolView === 'image-gen' && (
              <ImageGeneratorScreen
                customGeminiApiKey={geminiSettings.customApiKey}
              />
            )}

            {toolView === 'photo-editor' && <PhotoEditorScreen />}

            {toolView === 'pdf-tools' && (
              <PdfToolsScreen
                language={language}
                customGeminiApiKey={geminiSettings.customApiKey}
              />
            )}

            {toolView === 'vision' && (
              <VisionPanel
                memories={memoryEnabled ? memories : []}
                customGeminiApiKey={geminiSettings.customApiKey}
                onSpeakResponse={(text) => {
                  appendVoiceMessage({ role: 'assistant', text });
                  speakText(text);
                }}
              />
            )}

            {toolView === 'memory' && (
              <MemoryPanel
                memories={memories}
                memoryEnabled={memoryEnabled}
                onToggleEnabled={(enabled) => {
                  MemoryRepository.setEnabled(enabled);
                  setMemoryEnabled(enabled);
                }}
                onAddMemory={(category: MemoryCategory, content: string) => {
                  setMemories(MemoryRepository.add({ category, content }));
                }}
                onDeleteMemory={(id) => setMemories(MemoryRepository.remove(id))}
                onClearAll={() => setMemories(MemoryRepository.clear())}
              />
            )}

            {toolView === 'android' && <AndroidProjectPanel />}

            {toolView === 'voice' && (
              <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-stretch">
                {/* Voice Core */}
                <section className="rounded-2xl border border-slate-800 bg-[#0A1124] p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Voice Assistant
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        if (liveCallMode) stopEverything();
                        else {
                          setLiveCallMode(true);
                          setContinuousMode(true);
                          startListening();
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl ${
                        liveCallMode
                          ? 'bg-rose-500 text-white'
                          : 'border border-sky-500/40 text-sky-300 hover:bg-sky-500/10'
                      }`}
                    >
                      {liveCallMode ? (
                        <PhoneOff className="w-3.5 h-3.5" />
                      ) : (
                        <PhoneCall className="w-3.5 h-3.5" />
                      )}
                      <span>{liveCallMode ? 'End Call' : 'Live Call'}</span>
                    </button>
                  </div>

                  <YesminCoreVisualizer
                    state={assistantState}
                    analyser={analyser}
                    liveCallMode={liveCallMode}
                    interimTranscript={interimTranscript}
                  />

                  <div className="space-y-4">
                    <div className="flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          assistantState === 'idle'
                            ? startListening()
                            : stopEverything()
                        }
                        aria-label="Toggle Microphone"
                        className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform active:scale-95 ${
                          assistantState === 'listening'
                            ? 'bg-sky-400 text-slate-950 shadow-[0_0_28px_rgba(56,189,248,0.45)]'
                            : assistantState === 'idle'
                            ? 'bg-slate-800 text-sky-300 border border-sky-400/40 hover:bg-slate-700'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {assistantState === 'idle' ? (
                          <Mic className="w-7 h-7" />
                        ) : (
                          <MicOff className="w-7 h-7" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          stopAudioPlayback();
                          if (activeSessionRef.current && continuousMode) {
                            startListening();
                          } else {
                            setAssistantState('idle');
                          }
                        }}
                        disabled={assistantState !== 'speaking'}
                        className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-700 bg-[#050917] text-slate-200 hover:border-rose-500/50 disabled:opacity-35"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop Speaking</span>
                      </button>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 space-y-2">
                      <p className="text-xs text-slate-400">Sample Commands</p>
                      <div className="flex flex-wrap gap-1.5">
                        {SAMPLE_VOICE_PROMPTS.map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => processVoiceUtterance(sample)}
                            className="text-left px-2.5 py-1.5 text-xs rounded-lg border border-slate-800 bg-[#050917] text-slate-300 hover:border-sky-400/50"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Voice Transcript & Actions */}
                <section className="rounded-2xl border border-slate-800 bg-[#0A1124] flex flex-col min-h-[460px] max-h-[680px]">
                  <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">
                      Voice Session Transcript
                    </span>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={continuousMode}
                        onChange={(e) => setContinuousMode(e.target.checked)}
                        className="accent-sky-400"
                      />
                      <span>Continuous Listen</span>
                    </label>
                  </div>

                  {incomingCallBanner && (
                    <div className="mx-5 mt-4 p-4 rounded-xl border border-sky-500/40 bg-sky-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-sky-200">
                          Incoming Call: {incomingCallBanner.callerName}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {incomingCallBanner.statusNote ||
                            'YESMIN asks: "Sir, Papa ka call hai. Answer karna hai?"'}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setIncomingCallBanner((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    statusNote:
                                      'Requires Android ROLE_DIALER + ANSWER_PHONE_CALLS via YesminInCallService.',
                                  }
                                : null
                            )
                          }
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-500 text-slate-950"
                        >
                          Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => setIncomingCallBanner(null)}
                          className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {voiceMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm border ${
                            msg.role === 'user'
                              ? 'bg-sky-950/40 border-sky-500/30 text-slate-100'
                              : msg.role === 'system'
                              ? 'bg-rose-950/25 border-rose-500/35 text-rose-200'
                              : 'bg-[#050917] border-slate-800 text-slate-100'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                          {msg.action && (
                            <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5 text-xs">
                              <p className="font-medium text-sky-300">
                                {msg.action.category} · {msg.action.label}
                              </p>
                              <p className="text-slate-400">{msg.action.detail}</p>
                              {msg.action.externalUrl && (
                                <a
                                  href={msg.action.externalUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-sky-300 underline"
                                >
                                  <span>Launch Action</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {pendingConfirmation && (
                      <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-950/20 flex items-center justify-between gap-3">
                        <span className="text-xs text-amber-200">
                          Confirm: {pendingConfirmation.summary}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => processVoiceUtterance('Yes, confirm.')}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-500 text-slate-950"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => processVoiceUtterance('No, cancel.')}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    )}
                    <div ref={voiceEndRef} />
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!voiceTextInput.trim()) return;
                      const val = voiceTextInput;
                      setVoiceTextInput('');
                      processVoiceUtterance(val);
                    }}
                    className="p-4 border-t border-slate-800/80 flex gap-2"
                  >
                    <input
                      type="text"
                      value={voiceTextInput}
                      onChange={(e) => setVoiceTextInput(e.target.value)}
                      placeholder="Type a voice command..."
                      className="flex-1 min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-700 bg-[#050917] text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={!voiceTextInput.trim() || assistantState === 'thinking'}
                      className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl bg-sky-400 text-slate-950 disabled:opacity-40 flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send</span>
                    </button>
                  </form>
                </section>
              </div>
            )}
          </div>
        )}

        {activeTab === 'premium' && <PremiumScreen />}

        {activeTab === 'profile' && (
          <ProfileSettingsScreen
            t={t}
            language={language}
            onChangeLanguage={handleLanguageChange}
            account={account}
            onSaveAccount={handleSaveAccount}
            onDeleteAccountData={handleDeleteAccountData}
            onReplaySplash={() => setShowSplash(true)}
            elevenLabs={elevenLabs}
            gemini={geminiSettings}
            contacts={contacts}
            onSaveElevenLabs={(next) => {
              SettingsRepository.saveElevenLabsSettings(next);
              setElevenLabs(next);
            }}
            onSaveGemini={(next) => {
              SettingsRepository.saveGeminiSettings(next);
              setGeminiSettings(next);
            }}
            onSaveContacts={(next) => {
              ContactsRepository.saveAll(next);
              setContacts(next);
            }}
            onSimulateIncomingCall={handleSimulateIncomingCall}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (5 tabs, <= 15% height, 44px+ hitboxes) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/90 bg-[#050917]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'tools') setToolView('hub');
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
