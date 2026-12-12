import React, { useState } from 'react';
import {
  HelpCircle,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { AppLanguage, TranslationStrings } from '../i18n/translations';
import { ContactEntry, ElevenLabsSettings, GeminiSettings } from '../types/assistant';
import { SettingsPanel } from './SettingsPanel';

export interface UserAccountProfile {
  signedIn: boolean;
  name: string;
  email: string;
}

interface ProfileSettingsScreenProps {
  t: TranslationStrings;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  account: UserAccountProfile;
  onSaveAccount: (next: UserAccountProfile) => void;
  onDeleteAccountData: () => void;
  onReplaySplash: () => void;
  elevenLabs: ElevenLabsSettings;
  gemini: GeminiSettings;
  contacts: ContactEntry[];
  onSaveElevenLabs: (settings: ElevenLabsSettings) => void;
  onSaveGemini: (settings: GeminiSettings) => void;
  onSaveContacts: (contacts: ContactEntry[]) => void;
  onSimulateIncomingCall: (callerName: string) => void;
}

export const ProfileSettingsScreen: React.FC<ProfileSettingsScreenProps> = ({
  t,
  language,
  onChangeLanguage,
  account,
  onSaveAccount,
  onDeleteAccountData,
  onReplaySplash,
  elevenLabs,
  gemini,
  contacts,
  onSaveElevenLabs,
  onSaveGemini,
  onSaveContacts,
  onSimulateIncomingCall,
}) => {
  const [nameInput, setNameInput] = useState(account.name);
  const [emailInput, setEmailInput] = useState(account.email);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onSaveAccount({
      signedIn: true,
      name: nameInput.trim(),
      email: emailInput.trim() || 'user@yesmin.ai',
    });
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-8 pb-10">
      <div className="pb-4 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.profile.title}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Manage account profile, Bengali/English language, privacy disclosures, and API settings.
          </p>
        </div>

        <button
          type="button"
          onClick={onReplaySplash}
          className="min-h-[44px] flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.profile.replaySplash}</span>
        </button>
      </div>

      {/* Account & Language Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-sky-500/30 to-purple-500/30 border border-sky-400/40 flex items-center justify-center">
              <User className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {t.profile.signInTitle}
              </h3>
              <p className="text-xs text-slate-400">
                {account.signedIn ? `${account.name} · ${account.email}` : 'Guest Session'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSignInSubmit} className="space-y-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Display Name"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-700 bg-[#050917] text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Email Address"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-700 bg-[#050917] text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                className="min-h-[44px] flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-sky-400 text-slate-950 hover:bg-sky-300"
              >
                <LogIn className="w-4 h-4" />
                <span>{account.signedIn ? 'Update Profile' : 'Sign In'}</span>
              </button>
              {account.signedIn && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveAccount({ signedIn: false, name: 'Explorer', email: '' })
                  }
                  className="min-h-[44px] flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.profile.signOut}</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Language, Privacy, Support & Account Deletion */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-white">
              {t.profile.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                  language === 'en'
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-[#050917] text-slate-300'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('bn')}
                className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                  language === 'bn'
                    ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                    : 'border-slate-700 bg-[#050917] text-slate-300'
                }`}
              >
                বাংলা (Bengali)
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowPrivacy((v) => !v)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#050917] text-left text-xs font-medium text-slate-200 hover:border-sky-400/50 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400" />
                <span>{t.profile.privacyPolicy}</span>
              </span>
              <span className="text-slate-500">{showPrivacy ? 'Hide' : 'View'}</span>
            </button>

            {showPrivacy && (
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#050917] text-xs text-slate-400 leading-relaxed space-y-1.5">
                <p>
                  • API keys for backend AI requests are kept on the server and never embedded inside Android APKs.
                </p>
                <p>
                  • Microphone, Camera, and Storage permissions are requested strictly when you open those features.
                </p>
                <p>
                  • Chat history, contacts, and preferences stay on your device unless you delete them below.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSupport((v) => !v)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-800 bg-[#050917] text-left text-xs font-medium text-slate-200 hover:border-purple-400/50 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-purple-400" />
                <span>{t.profile.support}</span>
              </span>
              <span className="text-slate-500">{showSupport ? 'Hide' : 'View'}</span>
            </button>

            {showSupport && (
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#050917] text-xs text-slate-400 leading-relaxed">
                For Android build help, keystore signing, or backend deployment steps, open Tools → Android Studio Project & Release Build and inspect <span className="font-mono text-sky-300">README_PLACEMENT.md</span>.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border border-rose-500/40 text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.profile.deleteAccount}</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-950/30 space-y-2">
                <p className="text-xs text-rose-200">
                  Clear all local chats, memories, contacts, and profile data?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAccountData();
                      setConfirmDelete(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-500 text-white"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Existing Credentials & Voice Settings */}
      <SettingsPanel
        elevenLabs={elevenLabs}
        gemini={gemini}
        contacts={contacts}
        onSaveElevenLabs={onSaveElevenLabs}
        onSaveGemini={onSaveGemini}
        onSaveContacts={onSaveContacts}
        onSimulateIncomingCall={onSimulateIncomingCall}
      />
    </div>
  );
};
