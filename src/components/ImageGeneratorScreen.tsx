import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Loader2, Sparkles, Wand2 } from 'lucide-react';

interface ImageGeneratorScreenProps {
  customGeminiApiKey: string;
}

const STYLES = [
  'Futuristic Neon',
  'Cinematic Realism',
  '3D Octane Render',
  'Digital Illustration',
  'Minimalist Gold',
];

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4'];

export const ImageGeneratorScreen: React.FC<ImageGeneratorScreenProps> = ({
  customGeminiApiKey,
}) => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState(STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [enhancedPrompt, setEnhancedPrompt] = useState('');
  const [enhancing, setEnhancing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [copied, setCopied] = useState(false);

  const handleEnhance = async () => {
    if (!prompt.trim()) return;
    setEnhancing(true);
    setStatusNotice('');
    try {
      const resp = await fetch('/api/image/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style,
          aspectRatio,
          customGeminiApiKey,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        setStatusNotice(data.error || 'Failed to enhance prompt.');
        return;
      }
      setEnhancedPrompt(data.enhancedPrompt);
    } catch {
      setStatusNotice('Network error while enhancing prompt.');
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setStatusNotice('');
    try {
      const resp = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: enhancedPrompt || prompt,
          style,
          aspectRatio,
        }),
      });
      const data = await resp.json();
      setStatusNotice(
        data.error ||
          'Live image synthesis requires a billing-enabled Gemini image API key.'
      );
    } catch {
      setStatusNotice('Network error reaching image service.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 pb-8">
      <div className="pb-4 border-b border-slate-800/80">
        <h2 className="font-display text-2xl font-bold text-white">
          AI Image Generator
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Craft detailed prompts with Gemini 4 Hydrogen and connect a billing-enabled image synthesis backend for pixel generation.
        </p>
      </div>

      {/* Honest API Disclosure */}
      <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-950/20 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed space-y-1">
          <p className="font-semibold text-amber-300">
            Image Synthesis Billing Requirement
          </p>
          <p>
            Paid Gemini image synthesis (gemini-3.1-flash-lite-image) was not enabled in this session, so pixel generation is paused rather than showing fake images. Prompt Enhancement works live via Gemini 4 Hydrogen, and the Android & Express API endpoints are ready once a billing-enabled image key is attached on your server.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Controls */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Image Prompt (English or বাংলা)
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what you want to create (e.g., Futuristic cyber Bengal tiger in neon rain)..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#050917] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">Style</label>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setStyle(item)}
                  className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors min-h-[40px] ${
                    style === item
                      ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                      : 'border-slate-700/80 bg-[#050917] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Aspect Ratio
            </label>
            <div className="flex flex-wrap gap-2">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-3.5 py-2 text-xs font-mono rounded-xl border transition-colors min-h-[40px] ${
                    aspectRatio === ratio
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700/80 bg-[#050917] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleEnhance}
              disabled={!prompt.trim() || enhancing}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20 disabled:opacity-40 transition-colors"
            >
              {enhancing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              <span>Enhance Prompt</span>
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!prompt.trim() || generating}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 disabled:opacity-40 transition-all"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Generate Image</span>
            </button>
          </div>
        </div>

        {/* Output / Enhanced Prompt Preview */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">
              Studio Output & Prompt Preview
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {style} · {aspectRatio}
            </span>
          </div>

          {enhancedPrompt && (
            <div className="p-4 rounded-xl border border-sky-500/30 bg-[#050917] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sky-300">
                  Gemini-Enhanced Studio Prompt
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(enhancedPrompt);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="flex items-center gap-1 text-xs text-slate-300 hover:text-white"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-sm text-slate-100 leading-relaxed">{enhancedPrompt}</p>
            </div>
          )}

          {statusNotice ? (
            <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-950/20 text-sm text-amber-200 leading-relaxed">
              {statusNotice}
            </div>
          ) : (
            <div className="h-56 rounded-xl border border-dashed border-slate-700 bg-[#050917] flex flex-col items-center justify-center p-6 text-center">
              <Sparkles className="w-8 h-8 text-purple-400 mb-2" />
              <p className="text-sm text-slate-300">
                Use Enhance Prompt to refine your concept, or connect a billing-enabled image API key on your backend to render pixels.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
