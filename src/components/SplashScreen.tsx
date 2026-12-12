import React, { useEffect } from 'react';
import { YesminStarLogo } from './YesminStarLogo';

interface SplashScreenProps {
  tagline: string;
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ tagline, onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(onFinish, 1700);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-50 bg-[#050917] flex flex-col items-center justify-center p-6">
      <div className="relative flex flex-col items-center text-center">
        {/* Ambient Glow behind A-star Logo */}
        <div
          className="absolute -inset-12 rounded-full opacity-60 blur-3xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(168,85,247,0.35) 0%, rgba(56,189,248,0.22) 50%, transparent 75%)',
          }}
        />

        <div className="relative animate-core-breathe">
          <YesminStarLogo size={96} />
        </div>

        <h1 className="relative mt-6 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          AI <span className="text-sky-400">Yesmin</span>{' '}
          <span className="text-amber-400">AI</span>
        </h1>

        <p className="relative mt-2 text-sm sm:text-base text-slate-300">
          {tagline}
        </p>

        {/* Animated Orbital Progress Bar */}
        <div className="relative mt-8 w-44 h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-purple-500 to-amber-400 animate-pulse"
            style={{ width: '78%' }}
          />
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="relative mt-8 px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors min-h-[44px]"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
