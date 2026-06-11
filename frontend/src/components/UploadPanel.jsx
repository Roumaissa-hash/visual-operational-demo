import { ImagePlus, LoaderCircle, ScanSearch, UploadCloud } from "lucide-react";
import { useRef } from "react";

const samples = [
  ["Clear Walkway", "normal_zone_102.jpg"],
  ["Blocked Walkway", "blocked_walkway.jpg"],
];

export default function UploadPanel({ file, loading, onFile, onAnalyze, onSample }) {
  const inputRef = useRef(null);

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-3">
        <ScanSearch className="text-cyan" size={22} />
        <div><p className="eyebrow">Visual Inspection</p><h2 className="mt-1 font-bold">Analyze Zone Image</h2></div>
      </div>
      <button
        className="mt-5 flex w-full flex-col items-center rounded-xl border border-dashed border-slate-600 bg-slate-950/30 px-4 py-7 text-center transition hover:border-cyan/50 hover:bg-cyan/5"
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud className="text-cyan" />
        <span className="mt-3 text-sm font-semibold">{file ? file.name : "Select a test image"}</span>
        <span className="mt-1 text-xs text-slate-500">JPG, PNG or WEBP</span>
      </button>
      <input ref={inputRef} className="hidden" type="file" accept="image/*" onChange={(event) => onFile(event.target.files[0])} />
      <button
        disabled={!file || loading}
        onClick={onAnalyze}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan px-4 py-3 text-sm font-bold text-ink transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? <LoaderCircle className="animate-spin" size={18} /> : <ImagePlus size={18} />}
        {loading ? "Analyzing operational state..." : "Analyze Image"}
      </button>
      <p className="eyebrow mt-6">Demo Samples</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {samples.map(([label, path]) => (
          <button key={path} onClick={() => onSample(path)} className="rounded-lg border border-line bg-slate-950/30 p-2.5 text-left text-[11px] font-semibold text-slate-400 transition hover:border-cyan/40 hover:text-cyan">
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
