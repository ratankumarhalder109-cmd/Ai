import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree, ShieldAlert } from 'lucide-react';
import { ALL_ANDROID_FILES, downloadAndroidProjectZip } from '../android';

export const AndroidProjectPanel: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(ALL_ANDROID_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedFile = useMemo(
    () => ALL_ANDROID_FILES.find((f) => f.path === selectedPath) || ALL_ANDROID_FILES[0],
    [selectedPath]
  );

  const groupedFiles = useMemo(() => {
    const groups = new Map<string, typeof ALL_ANDROID_FILES>();
    for (const file of ALL_ANDROID_FILES) {
      const list = groups.get(file.layer) || [];
      list.push(file);
      groups.set(file.layer, list);
    }
    return Array.from(groups.entries());
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">
            Android Studio Project (Kotlin & Jetpack Compose)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Complete modular codebase with Gradle Kotlin DSL, AndroidManifest permissions, Room DB, CameraX, EncryptedSharedPreferences, and InCallService.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Packaging ZIP...' : 'Download Android Project (.zip)'}</span>
        </button>
      </div>

      {/* Android OS Platform & APK Conversion Guide */}
      <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-950/15 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
          <p className="font-semibold text-amber-300">
            How to Convert to an Installable Android APK
          </p>
          <p>
            This web sandbox does not include the Android SDK/Gradle compiler, so an APK binary cannot be compiled directly inside the browser. Download <span className="font-mono text-sky-300">AI-Yesmin-AI-Android.zip</span> above, then either: (1) open the extracted folder in Android Studio and click <span className="font-semibold text-white">Build → Build APK(s)</span>, or (2) upload the folder to GitHub so the included <span className="font-mono text-sky-300">.github/workflows/build-apk.yml</span> compiles <span className="font-mono text-sky-300">app-debug.apk</span> automatically in the cloud.
          </p>
        </div>
      </div>

      {/* Split Explorer + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 items-stretch">
        {/* File Tree */}
        <aside className="rounded-xl border border-slate-800 bg-[#0B111C] p-3 max-h-[640px] overflow-y-auto space-y-4">
          <div className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-slate-400">
            <FolderTree className="w-4 h-4 text-cyan-400" />
            <span>{ALL_ANDROID_FILES.length} Project Files</span>
          </div>
          {groupedFiles.map(([layer, files]) => (
            <div key={layer} className="space-y-1">
              <p className="px-2 text-[11px] font-medium text-slate-500">{layer}</p>
              {files.map((file) => {
                const fileName = file.path.split('/').pop() || file.path;
                const active = file.path === selectedFile.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    title={file.path}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 text-left text-xs rounded-lg transition-colors ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-300 font-medium'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{fileName}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Source Viewer */}
        <div className="rounded-xl border border-slate-800 bg-[#06090F] flex flex-col overflow-hidden max-h-[640px]">
          <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-800 bg-[#0B111C]">
            <div className="min-w-0">
              <p className="text-xs font-mono text-cyan-300 truncate">{selectedFile.path}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {selectedFile.layer} · {selectedFile.content.split('\n').length} lines
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-200 overflow-auto leading-relaxed flex-1">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
