import { ImageUp, LoaderCircle, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useRef } from "react";

export default function BaselineManagement({
  baseline,
  selectedFile,
  loading,
  onFile,
  onSave,
  onDelete,
}) {
  const inputRef = useRef(null);
  const hasBaseline = baseline.exists;

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Zone 102 Governance</p>
          <h2 className="mt-1 font-bold">Approved Baseline Management</h2>
        </div>
        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
          Approved Baseline Active
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs font-bold text-emerald-400">
        <ShieldCheck size={17} /> Approved Operational Baseline
      </div>

      <div className="mt-4 space-y-2 text-xs">
        {[
          ["Zone", "102 - Storage"],
          ["Baseline Version", "v1.0"],
          ["Approved State", "Walkway must remain clear"],
          ["Governance Status", "Approved"],
          ["Last Approval", "Demo Mode"],
          ["Rule Type", "Controlled Walkway Clearance"],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 border-b border-line pb-2">
            <span className="text-slate-500">{label}</span><strong className="text-right text-slate-300">{value}</strong>
          </div>
        ))}
      </div>

      {baseline.previewUrl && (
        <div className="mt-4">
          <p className="eyebrow mb-2">Reference Illustration</p>
          <img
            src={baseline.previewUrl}
            alt="Zone 102 approved baseline reference illustration"
            className="h-36 w-full rounded-xl border border-line bg-slate-950/30 object-contain"
          />
        </div>
      )}

      <button
        onClick={() => inputRef.current?.click()}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-slate-950/30 px-4 py-3 text-xs font-bold text-slate-300 transition hover:border-cyan/40 hover:text-cyan"
      >
        {hasBaseline ? <RotateCcw size={16} /> : <ImageUp size={16} />}
        {selectedFile?.name || (hasBaseline ? "Select updated reference" : "Add reference illustration")}
      </button>
      <input ref={inputRef} className="hidden" type="file" accept="image/*" onChange={(event) => onFile(event.target.files[0])} />

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          disabled={!selectedFile || loading}
          onClick={onSave}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan px-3 py-2.5 text-xs font-bold text-ink transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? <LoaderCircle className="animate-spin" size={15} /> : <ImageUp size={15} />}
          {hasBaseline ? "Update Approved Baseline" : "Save Approved Baseline"}
        </button>
        <button
          disabled={!hasBaseline || loading}
          onClick={onDelete}
          className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs font-bold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={15} /> Reset Baseline
        </button>
      </div>
    </section>
  );
}
