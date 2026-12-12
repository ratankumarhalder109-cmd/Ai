import React, { useRef, useState } from 'react';
import { Check, Copy, Download, FileText, FileUp, Loader2, Send } from 'lucide-react';
import { AppLanguage } from '../i18n/translations';

interface PdfToolsScreenProps {
  language: AppLanguage;
  customGeminiApiKey: string;
}

export const PdfToolsScreen: React.FC<PdfToolsScreenProps> = ({
  language,
  customGeminiApiKey,
}) => {
  const [pdfFile, setPdfFile] = useState<{ name: string; sizeKb: number; base64: string } | null>(null);
  const [question, setQuestion] = useState('Summarize this PDF document with key bullet points.');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('Please select a PDF smaller than 12 MB.');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPdfFile({
          name: file.name,
          sizeKb: Math.round(file.size / 1024),
          base64: reader.result,
        });
        setResult('');
      }
    };
    reader.readAsDataURL(file);
  };

  const analyzePdf = async (promptText: string) => {
    if (!pdfFile) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/pdf/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pdfBase64: pdfFile.base64,
          fileName: pdfFile.name,
          question: promptText,
          language,
          customGeminiApiKey,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        setErrorMsg(data.error || 'Failed to analyze PDF.');
        return;
      }
      setResult(data.reply);
    } catch {
      setErrorMsg('Network error while analyzing PDF.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportText = (ext: 'txt' | 'md') => {
    if (!result) return;
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(pdfFile?.name || 'document').replace(/\.pdf$/i, '')}-summary.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 pb-8">
      <div className="pb-4 border-b border-slate-800/80">
        <h2 className="font-display text-2xl font-bold text-white">PDF Tools</h2>
        <p className="text-sm text-slate-400 mt-1">
          Import PDF documents, generate concise summaries, ask questions in Bengali or English, and export results.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        {/* Upload & Actions */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleSelectPdf}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-6 rounded-2xl border border-dashed border-slate-700 bg-[#050917] hover:border-sky-400/60 transition-colors text-center space-y-2"
          >
            <FileUp className="w-8 h-8 text-sky-400 mx-auto" />
            <p className="text-sm font-medium text-slate-200">
              {pdfFile ? pdfFile.name : 'Import PDF Document'}
            </p>
            <p className="text-xs text-slate-500 font-mono">
              {pdfFile ? `${pdfFile.sizeKb} KB · Ready` : 'Max 12 MB · application/pdf'}
            </p>
          </button>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Quick Actions</p>
            {[
              'Summarize this PDF document with key bullet points.',
              'এই পিডিএফ ডকুমেন্টের মূল সারাংশ বাংলায় লিখুন।',
              'Extract all action items, dates, and key numbers from this PDF.',
            ].map((q) => (
              <button
                key={q}
                type="button"
                disabled={!pdfFile || loading}
                onClick={() => {
                  setQuestion(q);
                  analyzePdf(q);
                }}
                className="w-full text-left px-3 py-2.5 text-xs rounded-xl border border-slate-800 bg-[#050917] text-slate-300 hover:border-purple-400/50 disabled:opacity-40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Question Bar & Output */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              analyzePdf(question);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask any question about this PDF..."
              className="flex-1 min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-700 bg-[#050917] text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!pdfFile || loading}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 disabled:opacity-40 flex items-center gap-2 shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Analyze</span>
            </button>
          </form>

          {errorMsg && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-800 bg-[#050917] min-h-[260px] flex flex-col justify-between space-y-4">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-sky-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Reading PDF with Gemini...</span>
              </div>
            ) : result ? (
              <>
                <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {result}
                </p>
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(result);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 min-h-[36px]"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportText('txt')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 min-h-[36px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportText('md')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 min-h-[36px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .MD</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 text-center py-10">
                <FileText className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-sm text-slate-400">
                  Import a PDF document and choose an action to view summaries or answers here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
