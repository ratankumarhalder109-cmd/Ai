import React, { useState } from 'react';
import { Eye, EyeOff, PhoneIncoming, Plus, Save, Trash2 } from 'lucide-react';
import { DEFAULT_ELEVENLABS_VOICES } from '../services/storage';
import { ContactEntry, ElevenLabsSettings, GeminiSettings } from '../types/assistant';

interface SettingsPanelProps {
  elevenLabs: ElevenLabsSettings;
  gemini: GeminiSettings;
  contacts: ContactEntry[];
  onSaveElevenLabs: (settings: ElevenLabsSettings) => void;
  onSaveGemini: (settings: GeminiSettings) => void;
  onSaveContacts: (contacts: ContactEntry[]) => void;
  onSimulateIncomingCall: (callerName: string) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  elevenLabs,
  gemini,
  contacts,
  onSaveElevenLabs,
  onSaveGemini,
  onSaveContacts,
  onSimulateIncomingCall,
}) => {
  const [elKey, setElKey] = useState(elevenLabs.apiKey);
  const [elVoice, setElVoice] = useState(elevenLabs.voiceId);
  const [browserFallback, setBrowserFallback] = useState(elevenLabs.browserFallbackEnabled);
  const [showElKey, setShowElKey] = useState(false);
  const [elSavedMsg, setElSavedMsg] = useState('');

  const [gemKey, setGemKey] = useState(gemini.customApiKey);
  const [showGemKey, setShowGemKey] = useState(false);
  const [gemSavedMsg, setGemSavedMsg] = useState('');

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelation, setContactRelation] = useState('');

  const handleSaveElevenLabs = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveElevenLabs({
      apiKey: elKey.trim(),
      voiceId: elVoice.trim() || DEFAULT_ELEVENLABS_VOICES[0].id,
      browserFallbackEnabled: browserFallback,
    });
    setElSavedMsg('ElevenLabs credentials saved locally.');
    setTimeout(() => setElSavedMsg(''), 2500);
  };

  const handleSaveGemini = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGemini({ customApiKey: gemKey.trim() });
    setGemSavedMsg('Gemini API key saved in isolated local storage.');
    setTimeout(() => setGemSavedMsg(''), 2500);
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    const next: ContactEntry[] = [
      ...contacts,
      {
        id: `c_${Date.now()}`,
        name: contactName.trim(),
        phone: contactPhone.trim(),
        relation: contactRelation.trim() || undefined,
      },
    ];
    onSaveContacts(next);
    setContactName('');
    setContactPhone('');
    setContactRelation('');
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-8">
      <div className="pb-5 border-b border-slate-800/80">
        <h2 className="text-xl font-semibold text-slate-100">Assistant Settings & Credentials</h2>
        <p className="text-sm text-slate-400 mt-1">
          ElevenLabs and Gemini credentials are stored in completely separate storage keys and never hardcoded.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: ElevenLabs Settings */}
        <form
          onSubmit={handleSaveElevenLabs}
          className="rounded-xl border border-slate-800 bg-[#0B111C] p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-cyan-300">ElevenLabs Voice Settings</h3>
            <p className="text-xs text-slate-400 mt-1">
              Powers natural multilingual voice synthesis for all YESMIN responses.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              ElevenLabs API Key
            </label>
            <div className="relative">
              <input
                type={showElKey ? 'text' : 'password'}
                value={elKey}
                onChange={(e) => setElKey(e.target.value)}
                placeholder="xi-api-key..."
                autoComplete="off"
                className="w-full pr-10 pl-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={() => setShowElKey((v) => !v)}
                aria-label="Toggle ElevenLabs API key visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
              >
                {showElKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Preset Voice Selection
            </label>
            <select
              value={
                DEFAULT_ELEVENLABS_VOICES.some((v) => v.id === elVoice) ? elVoice : 'custom'
              }
              onChange={(e) => {
                if (e.target.value !== 'custom') setElVoice(e.target.value);
              }}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              {DEFAULT_ELEVENLABS_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
              <option value="custom">Custom Voice ID</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              ElevenLabs Voice ID
            </label>
            <input
              type="text"
              value={elVoice}
              onChange={(e) => setElVoice(e.target.value)}
              placeholder="21m00Tcm4TlvDq8ikWAM"
              className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={browserFallback}
              onChange={(e) => setBrowserFallback(e.target.checked)}
              className="mt-0.5 accent-cyan-500"
            />
            <span>
              Allow Browser Speech Synthesis fallback if ElevenLabs key is not set (when unchecked, real ElevenLabs errors report &ldquo;Sir, voice service temporarily unavailable hai.&rdquo;)
            </span>
          </label>

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save ElevenLabs</span>
            </button>
            {elSavedMsg && <span className="text-xs text-emerald-400">{elSavedMsg}</span>}
          </div>
        </form>

        {/* Section 2: Gemini Settings (Isolated) */}
        <form
          onSubmit={handleSaveGemini}
          className="rounded-xl border border-slate-800 bg-[#0B111C] p-5 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-amber-300">
                Gemini AI Settings (Separate Vault)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Isolated from ElevenLabs credentials. Leave blank to use the workspace server key automatically, or enter a personal Gemini API key override.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Gemini API Key (Optional Override)
              </label>
              <div className="relative">
                <input
                  type={showGemKey ? 'text' : 'password'}
                  value={gemKey}
                  onChange={(e) => setGemKey(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  className="w-full pr-10 pl-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGemKey((v) => !v)}
                  aria-label="Toggle Gemini API key visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                >
                  {showGemKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-800 bg-[#06090F] text-xs text-slate-400 space-y-1.5">
              <p className="font-medium text-slate-200">Credential Isolation Status</p>
              <p>ElevenLabs Key Store: <span className="font-mono text-cyan-400">yesmin_elevenlabs_credentials_v1</span></p>
              <p>Gemini Key Store: <span className="font-mono text-amber-400">yesmin_gemini_credentials_v1</span></p>
              <p>Android Target Vault: <span className="font-mono text-slate-300">EncryptedSharedPreferences (AES-256)</span></p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Gemini Key</span>
            </button>
            {gemSavedMsg && <span className="text-xs text-emerald-400">{gemSavedMsg}</span>}
          </div>
        </form>
      </div>

      {/* Contacts Directory & Incoming Call Assistant Preview */}
      <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Contacts Directory & Incoming Call Assistant
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Used by voice calling, WhatsApp automation, and caller identification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSimulateIncomingCall('Papa')}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 transition-colors shrink-0"
          >
            <PhoneIncoming className="w-3.5 h-3.5" />
            <span>Test Incoming Call (Papa)</span>
          </button>
        </div>

        <form
          onSubmit={handleAddContact}
          className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_140px_auto] gap-3"
        >
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Name (e.g., Rahul)"
            className="px-3 py-2 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Phone (+91...)"
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            value={contactRelation}
            onChange={(e) => setContactRelation(e.target.value)}
            placeholder="Relation"
            className="px-3 py-2 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#06090F]">
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-medium text-slate-100">{c.name}</span>
                {c.relation && (
                  <span className="text-xs text-slate-400">· {c.relation}</span>
                )}
                <span className="text-xs font-mono text-cyan-400">{c.phone}</span>
              </div>
              <button
                type="button"
                onClick={() => onSaveContacts(contacts.filter((item) => item.id !== c.id))}
                aria-label={`Remove ${c.name}`}
                className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
