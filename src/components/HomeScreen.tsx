import React, { useState } from 'react';
import {
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';
import { YesminStarLogo } from './YesminStarLogo';

export type HomeFeatureRoute =
  | 'chat'
  | 'image-gen'
  | 'voice'
  | 'photo-editor'
  | 'pdf-tools'
  | 'tools';

interface HomeScreenProps {
  t: TranslationStrings;
  userName: string;
  onQuickChat: (prompt: string) => void;
  onNavigateFeature: (route: HomeFeatureRoute) => void;
}

const TRENDING_CREATIONS = [
  {
    id: 'tr1',
    title: 'Aurora Observatory',
    style: 'Architectural Concept',
    prompt: 'Floating deep-navy glass observatory under electric blue and neon purple aurora',
    image: '/src/assets/images/trending_cosmic_architect_1796990019663.jpg',
  },
  {
    id: 'tr2',
    title: 'Luminous Crystal Lotus',
    style: '3D Macro Render',
    prompt: 'Translucent crystal lotus with glowing electric blue veins and golden pollen',
    image: '/src/assets/images/trending_neural_botanical_1796990020447.jpg',
  },
  {
    id: 'tr3',
    title: 'Dhaka Horizon 2090',
    style: 'Bengal Futurism',
    prompt: 'Futuristic riverfront Dhaka skyline at twilight with golden crescent moonlight',
    image: '/src/assets/images/trending_bengal_futurism_1796990021168.jpg',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  userName,
  onQuickChat,
  onNavigateFeature,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickInput.trim()) {
      onQuickChat(quickInput.trim());
      setQuickInput('');
    } else {
      onNavigateFeature('chat');
    }
  };

  const featureCards: Array<{
    id: HomeFeatureRoute;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'chat',
      title: t.home.cards.chat.title,
      desc: t.home.cards.chat.desc,
      icon: <MessageSquare className="w-5 h-5 text-sky-400" />,
      accent: 'hover:border-sky-500/50',
    },
    {
      id: 'image-gen',
      title: t.home.cards.imageGen.title,
      desc: t.home.cards.imageGen.desc,
      icon: <Sparkles className="w-5 h-5 text-purple-400" />,
      accent: 'hover:border-purple-500/50',
    },
    {
      id: 'voice',
      title: t.home.cards.voice.title,
      desc: t.home.cards.voice.desc,
      icon: <Mic className="w-5 h-5 text-sky-300" />,
      accent: 'hover:border-sky-400/50',
    },
    {
      id: 'photo-editor',
      title: t.home.cards.photoEditor.title,
      desc: t.home.cards.photoEditor.desc,
      icon: <Sliders className="w-5 h-5 text-amber-400" />,
      accent: 'hover:border-amber-500/50',
    },
    {
      id: 'pdf-tools',
      title: t.home.cards.pdfTools.title,
      desc: t.home.cards.pdfTools.desc,
      icon: <FileText className="w-5 h-5 text-purple-300" />,
      accent: 'hover:border-purple-400/50',
    },
    {
      id: 'tools',
      title: t.home.cards.moreTools.title,
      desc: t.home.cards.moreTools.desc,
      icon: <Layers className="w-5 h-5 text-amber-300" />,
      accent: 'hover:border-amber-400/50',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto w-full space-y-8 pb-6">
      {/* Hero / Welcome Section */}
      <section className="rounded-3xl border border-slate-800/90 bg-gradient-to-br from-[#0B132B] via-[#091026] to-[#120D28] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-amber-400">
              {t.brandTagline}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight text-balance">
              {t.home.welcomePrefix}, {userName || 'Explorer'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {t.home.welcomeSubtitle}
            </p>
          </div>

          <div className="hidden sm:flex items-center justify-center shrink-0">
            <YesminStarLogo size={76} />
          </div>
        </div>

        {/* AI Chat Input Field + Primary/Secondary CTAs */}
        <form onSubmit={handleQuickSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={t.home.quickPromptPlaceholder}
              className="flex-1 min-h-[48px] px-4 py-3 text-sm rounded-2xl border border-slate-700/90 bg-[#050917] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="min-h-[48px] px-6 py-3 rounded-2xl font-semibold text-sm text-slate-950 bg-gradient-to-r from-sky-400 via-purple-400 to-amber-300 hover:brightness-110 transition-all shadow-[0_0_24px_rgba(56,189,248,0.28)] flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>{t.primaryCta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateFeature('tools')}
              className="min-h-[48px] px-5 py-3 rounded-2xl font-medium text-sm text-slate-100 border border-slate-700 bg-[#0B132B]/70 hover:border-purple-400/60 transition-colors whitespace-nowrap shrink-0"
            >
              {t.secondaryCta}
            </button>
          </div>
        </form>
      </section>

      {/* Feature Cards Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          {t.home.featureTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featureCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateFeature(card.id)}
              className={`min-h-[104px] text-left p-5 rounded-2xl border border-slate-800/90 bg-[#0A1124] transition-all flex items-start gap-4 ${card.accent} hover:bg-[#0E1730]`}
            >
              <div className="w-11 h-11 rounded-xl bg-[#050917] border border-slate-800 flex items-center justify-center shrink-0">
                {card.icon}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-100">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Trending AI Creations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            {t.home.trendingTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigateFeature('image-gen')}
            className="text-xs font-medium text-sky-400 hover:text-sky-300 min-h-[44px] px-2"
          >
            {t.home.cards.imageGen.title} →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {TRENDING_CREATIONS.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-800/90 bg-[#0A1124] overflow-hidden flex flex-col"
            >
              <div className="relative aspect-square bg-[#050917] overflow-hidden">
                {!failedImages[item.id] ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0A1124] to-[#1A1035]">
                    <ImageIcon className="w-8 h-8 text-sky-400 mb-2" />
                    <span className="text-xs text-slate-300">{item.title}</span>
                  </div>
                )}
              </div>
              <div className="p-4 space-y-1">
                <div className="text-xs text-slate-400">
                  <span>{item.style}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                <p className="text-xs text-slate-400 line-clamp-2">{item.prompt}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
