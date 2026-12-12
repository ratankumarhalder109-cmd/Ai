import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Send, VideoOff } from 'lucide-react';
import { MemoryItem } from '../types/assistant';

interface VisionPanelProps {
  memories: MemoryItem[];
  customGeminiApiKey: string;
  onSpeakResponse: (text: string) => void;
}

const PRESET_QUESTIONS = [
  'Is photo mein kya hai?',
  'Is image mein kitne log hain?',
  'Is document ko explain karo.',
  'YESMIN, mere saamne kya hai?',
];

export const VisionPanel: React.FC<VisionPanelProps> = ({
  memories,
  customGeminiApiKey,
  onSpeakResponse,
}) => {
  const [mode, setMode] = useState<'photo' | 'camera'>('photo');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [question, setQuestion] = useState('Is photo mein kya hai?');
  const [analysis, setAnalysis] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [continuousVision, setContinuousVision] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    setContinuousVision(false);
    setCameraActive(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Camera API is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraActive(false);
      setErrorMsg('Camera permission denied or camera unavailable.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
        setAnalysis('');
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const runVisionRequest = async (base64Url: string, mime: string, promptText: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/assistant/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Url,
          mimeType: mime,
          prompt: promptText,
          memories: memories.map((m) => ({
            id: m.id,
            category: m.category,
            content: m.content,
          })),
          customGeminiApiKey,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        const msg = data.error || 'Sir, Gemini se response nahi aa raha.';
        setErrorMsg(msg);
        return;
      }
      setAnalysis(data.reply);
      onSpeakResponse(data.reply);
    } catch {
      setErrorMsg('Internet connection check kijiye.');
    } finally {
      setLoading(false);
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || !cameraActive || video.videoWidth === 0) {
      setErrorMsg('Camera is not active. Enable camera permission first.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frameUrl = canvas.toDataURL('image/jpeg', 0.82);
    setPreviewDataUrl(frameUrl);
    runVisionRequest(
      frameUrl,
      'image/jpeg',
      question.trim() || 'YESMIN, mere saamne kya hai?'
    );
  };

  useEffect(() => {
    if (!continuousVision || !cameraActive) return;
    const timer = setInterval(() => {
      if (!loading) {
        captureCameraFrame();
      }
    }, 6000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continuousVision, cameraActive, loading, question]);

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Vision & Photo Analysis</h2>
          <p className="text-sm text-slate-400 mt-1">
            Analyze photos or live camera frames with Gemini Vision and spoken ElevenLabs feedback.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B111C] border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('photo');
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'photo'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Photo Upload
          </button>
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'camera'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Camera Vision
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Viewport: Photo or Live Camera */}
        <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-4 space-y-4">
          {mode === 'photo' ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {previewDataUrl ? (
                <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-[#06090F]">
                  <img
                    src={previewDataUrl}
                    alt="Selected for YESMIN analysis"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-80 object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="h-64 rounded-lg border border-dashed border-slate-700 bg-[#06090F] flex flex-col items-center justify-center p-6 text-center">
                  <ImagePlus className="w-9 h-9 text-slate-500 mb-3" />
                  <p className="text-sm text-slate-300">Select a photo or document to analyze</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports PNG, JPEG, and WebP images
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
              >
                {previewDataUrl ? 'Choose Another Photo' : 'Select Photo'}
              </button>
            </>
          ) : (
            <>
              <div className="relative h-72 rounded-lg overflow-hidden border border-slate-800 bg-[#06090F] flex items-center justify-center">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6">
                    <VideoOff className="w-9 h-9 text-slate-500 mx-auto mb-3" />
                    <p className="text-sm text-slate-300">Camera preview is inactive</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Permission is required before YESMIN can inspect frames.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Enable Camera</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={captureCameraFrame}
                      disabled={loading}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture & Analyze</span>
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
                    >
                      Stop Camera
                    </button>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer ml-auto">
                      <input
                        type="checkbox"
                        checked={continuousVision}
                        onChange={(e) => setContinuousVision(e.target.checked)}
                        className="accent-cyan-500"
                      />
                      <span>Continuous (6s)</span>
                    </label>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right Panel: Question + Analysis Output */}
        <div className="rounded-xl border border-slate-800 bg-[#0B111C] p-4 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-400">
              Ask YESMIN about this image
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_QUESTIONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuestion(preset)}
                  className="px-2.5 py-1 text-xs rounded-md border border-slate-700/80 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question..."
                className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                disabled={loading || (mode === 'photo' && !previewDataUrl)}
                onClick={() => {
                  if (mode === 'camera') captureCameraFrame();
                  else if (previewDataUrl) runVisionRequest(previewDataUrl, mimeType, question);
                }}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 transition-colors shrink-0"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Analyze</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/30 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="p-4 rounded-lg border border-slate-800 bg-[#06090F] min-h-[180px]">
            <p className="text-xs font-medium text-slate-400 mb-2">YESMIN Vision Output</p>
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-amber-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing frame with Gemini Vision...</span>
              </div>
            ) : analysis ? (
              <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">{analysis}</p>
            ) : (
              <p className="text-sm text-slate-500">
                Select a photo or enable camera preview, then run analysis to get a spoken and text explanation.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
