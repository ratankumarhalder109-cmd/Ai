import React, { useEffect, useRef } from 'react';
import { Loader2, Mic, Radio, Volume2 } from 'lucide-react';
import { AssistantState } from '../types/assistant';

interface YesminCoreVisualizerProps {
  state: AssistantState;
  analyser: AnalyserNode | null;
  liveCallMode: boolean;
  interimTranscript: string;
}

const STATE_CONFIG: Record<
  AssistantState,
  { label: string; ringColor: string; accentClass: string; icon: React.ReactNode }
> = {
  idle: {
    label: 'Idle',
    ringColor: '#334155',
    accentClass: 'text-slate-400',
    icon: <Radio className="w-4 h-4" />,
  },
  listening: {
    label: 'Listening',
    ringColor: '#06B6D4',
    accentClass: 'text-cyan-400',
    icon: <Mic className="w-4 h-4" />,
  },
  thinking: {
    label: 'Thinking',
    ringColor: '#F59E0B',
    accentClass: 'text-amber-400',
    icon: <Loader2 className="w-4 h-4 animate-spin" />,
  },
  speaking: {
    label: 'Speaking',
    ringColor: '#22D3EE',
    accentClass: 'text-cyan-300',
    icon: <Volume2 className="w-4 h-4" />,
  },
};

export const YesminCoreVisualizer: React.FC<YesminCoreVisualizerProps> = ({
  state,
  analyser,
  liveCallMode,
  interimTranscript,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const config = STATE_CONFIG[state];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let phase = 0;
    const bufferLength = analyser ? analyser.frequencyBinCount : 32;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const gap = 4;
      const totalBarWidth = width - gap * (barCount - 1);
      const barWidth = Math.max(2, totalBarWidth / barCount);

      if (analyser && state === 'listening') {
        analyser.getByteFrequencyData(dataArray);
      }

      for (let i = 0; i < barCount; i++) {
        let norm = 0.08;
        if (state === 'listening' && analyser) {
          const idx = Math.floor((i / barCount) * Math.min(bufferLength, 48));
          norm = Math.max(0.1, dataArray[idx] / 255);
        } else if (state === 'listening') {
          norm = 0.2 + Math.abs(Math.sin(phase * 1.4 + i * 0.45)) * 0.45;
        } else if (state === 'speaking') {
          norm =
            0.22 +
            Math.abs(Math.sin(phase * 2.1 + i * 0.55)) * 0.65 *
              (0.6 + 0.4 * Math.cos(phase + i * 0.2));
        } else if (state === 'thinking') {
          norm = 0.14 + Math.abs(Math.sin(phase * 1.1 + i * 0.3)) * 0.22;
        }

        const barHeight = Math.max(4, norm * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        ctx.fillStyle =
          state === 'thinking'
            ? 'rgba(245, 158, 11, 0.85)'
            : state === 'idle'
            ? 'rgba(71, 85, 105, 0.55)'
            : 'rgba(6, 182, 212, 0.9)';

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      phase += 0.08;
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [state, analyser]);

  const isActive = state !== 'idle';

  return (
    <div className="flex flex-col items-center justify-center py-4 select-none">
      {/* Circular Futuristic AI Core */}
      <div className="relative w-56 h-56 flex items-center justify-center">
        {/* Outer subtle halo */}
        <div
          className={`absolute inset-2 rounded-full transition-opacity duration-300 ${
            isActive ? 'opacity-100' : 'opacity-30'
          }`}
          style={{
            boxShadow:
              state === 'thinking'
                ? '0 0 48px rgba(245, 158, 11, 0.18), inset 0 0 32px rgba(245, 158, 11, 0.08)'
                : '0 0 54px rgba(6, 182, 212, 0.22), inset 0 0 32px rgba(6, 182, 212, 0.08)',
          }}
        />

        {/* Rotating Geometric Ring 1 */}
        <svg
          viewBox="0 0 220 220"
          className={`absolute inset-0 w-full h-full ${
            isActive ? 'animate-spin-slow' : ''
          }`}
          aria-hidden="true"
        >
          <circle
            cx="110"
            cy="110"
            r="102"
            fill="none"
            stroke={config.ringColor}
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="10 8 2 8"
          />
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke={config.ringColor}
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="48 22 14 22"
          />
        </svg>

        {/* Counter-Rotating Inner Ring 2 */}
        <svg
          viewBox="0 0 220 220"
          className={`absolute inset-0 w-full h-full ${
            isActive ? 'animate-spin-reverse' : ''
          }`}
          aria-hidden="true"
        >
          <circle
            cx="110"
            cy="110"
            r="74"
            fill="none"
            stroke={state === 'thinking' ? '#F59E0B' : '#22D3EE'}
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="24 18"
          />
          <path
            d="M110 24 L110 34 M110 186 L110 196 M24 110 L34 110 M186 110 L196 110"
            stroke={config.ringColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* Central Core Node */}
        <div
          className={`relative w-28 h-28 rounded-full border flex flex-col items-center justify-center transition-colors duration-200 ${
            state === 'thinking'
              ? 'border-amber-500/50 bg-amber-950/20'
              : state === 'idle'
              ? 'border-slate-700 bg-[#0B111C]'
              : 'border-cyan-400/60 bg-cyan-950/25 animate-core-breathe'
          }`}
        >
          <span className="font-display text-lg font-bold tracking-[0.22em] text-slate-100">
            YESMIN
          </span>
          <span className="mt-1 text-[11px] font-mono text-slate-400">
            {liveCallMode ? 'Live Call' : 'Voice Core'}
          </span>
        </div>
      </div>

      {/* Explicit State Readout (Icon + Text Label) */}
      <div className={`mt-2 flex items-center gap-2 text-sm font-medium ${config.accentClass}`}>
        {config.icon}
        <span>{config.label}</span>
      </div>

      {/* Audio Waveform Canvas */}
      <div className="mt-4 w-full max-w-xs px-4 py-2.5 rounded-lg border border-slate-800/90 bg-[#0A101B]">
        <canvas
          ref={canvasRef}
          width={280}
          height={44}
          className="w-full h-11 block"
          aria-label="Audio waveform visualizer"
        />
      </div>

      {/* Live Interim STT Transcript */}
      <div className="mt-3 min-h-[24px] max-w-md text-center px-4">
        {interimTranscript ? (
          <p className="text-xs text-cyan-300/90 truncate">{interimTranscript}</p>
        ) : (
          <p className="text-xs text-slate-500">
            {state === 'listening'
              ? 'Speak naturally in English, Hindi, or Hinglish...'
              : state === 'speaking'
              ? 'Speaking response — tap Stop to interrupt'
              : state === 'thinking'
              ? 'Processing with Gemini...'
              : 'Press Microphone or Start Live Call to begin'}
          </p>
        )}
      </div>
    </div>
  );
};
