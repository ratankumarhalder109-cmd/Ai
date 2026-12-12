import React from 'react';
import {
  Brain,
  Camera,
  Code2,
  FileText,
  Mic,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';

export type ToolSubView =
  | 'hub'
  | 'image-gen'
  | 'voice'
  | 'photo-editor'
  | 'pdf-tools'
  | 'vision'
  | 'memory'
  | 'android';

interface ToolsHubScreenProps {
  t: TranslationStrings;
  onSelectTool: (tool: ToolSubView) => void;
}

export const ToolsHubScreen: React.FC<ToolsHubScreenProps> = ({
  t,
  onSelectTool,
}) => {
  const tools: Array<{
    id: ToolSubView;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'voice',
      title: t.home.cards.voice.title,
      desc: 'Continuous Speech-to-Text, Gemini intelligence, and natural voice output.',
      icon: <Mic className="w-5 h-5 text-sky-400" />,
      accent: 'hover:border-sky-400/50',
    },
    {
      id: 'photo-editor',
      title: t.home.cards.photoEditor.title,
      desc: 'Color presets, brightness/contrast sliders, rotate/flip, and PNG/JPEG export.',
      icon: <Sliders className="w-5 h-5 text-amber-400" />,
      accent: 'hover:border-amber-400/50',
    },
    {
      id: 'pdf-tools',
      title: t.home.cards.pdfTools.title,
      desc: 'Import PDFs, generate summaries, ask document questions, and export notes.',
      icon: <FileText className="w-5 h-5 text-purple-300" />,
      accent: 'hover:border-purple-400/50',
    },
    {
      id: 'image-gen',
      title: t.home.cards.imageGen.title,
      desc: 'Style & aspect-ratio prompt studio with live Gemini Prompt Enhancer.',
      icon: <Sparkles className="w-5 h-5 text-purple-400" />,
      accent: 'hover:border-purple-500/50',
    },
    {
      id: 'vision',
      title: 'Camera & Photo Vision',
      desc: 'Upload photos or open device camera for multimodal Gemini inspection.',
      icon: <Camera className="w-5 h-5 text-sky-300" />,
      accent: 'hover:border-sky-400/50',
    },
    {
      id: 'memory',
      title: 'Memory Manager',
      desc: 'Inspect, add, filter, or clear remembered preferences and context.',
      icon: <Brain className="w-5 h-5 text-amber-300" />,
      accent: 'hover:border-amber-400/50',
    },
    {
      id: 'android',
      title: 'Android Studio Project & Release Build',
      desc: 'Browse, copy, or download the Kotlin/Compose source, signed APK/AAB guide, and Gradle files.',
      icon: <Code2 className="w-5 h-5 text-emerald-400" />,
      accent: 'hover:border-emerald-400/50',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 pb-8">
      <div className="pb-4 border-b border-slate-800/80">
        <h2 className="font-display text-2xl font-bold text-white">
          AI Tools & Studio
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Select a capability to launch directly inside AI Yesmin AI.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => onSelectTool(tool.id)}
            className={`min-h-[120px] text-left p-5 rounded-2xl border border-slate-800/90 bg-[#0A1124] hover:bg-[#0E1730] transition-all flex flex-col justify-between gap-3 ${tool.accent}`}
          >
            <div className="w-11 h-11 rounded-xl border border-slate-800 bg-[#050917] flex items-center justify-center">
              {tool.icon}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">{tool.title}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tool.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
