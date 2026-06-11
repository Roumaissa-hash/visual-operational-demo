import { BellRing, CheckCircle2, CircleDot, ShieldCheck } from "lucide-react";

export default function AlertsPanel({ result }) {
  const hasAlert = result?.alert_generated;
  return (
    <section className="panel p-5">
      <div className="flex items-center gap-3"><BellRing className="text-amber-400" size={21} /><div><p className="eyebrow">Action Center</p><h2 className="mt-1 font-bold">Top Priority Alerts</h2></div></div>
      <div className={`mt-5 rounded-xl border p-4 ${hasAlert ? "border-red-500/30 bg-red-500/10" : "border-emerald-500/20 bg-emerald-500/5"}`}>
        <div className="flex gap-3">
          {hasAlert ? <CircleDot className="shrink-0 text-red-400" /> : <CheckCircle2 className="shrink-0 text-emerald-400" />}
          <div>
            <p className="text-sm font-bold">{hasAlert ? "Deviation from approved operational baseline detected." : "Zone 102 matches the approved operational baseline."}</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">Baseline Rule: Walkway must remain clear.</p>
            {hasAlert && <p className="mt-2 text-xs font-semibold text-red-300">Detected Issue: Blocking object inside controlled walkway.</p>}
          </div>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-5">
        <p className="eyebrow">Baseline Status</p>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-950/30 p-3">
          <span className="flex items-center gap-2 text-sm text-slate-300"><ShieldCheck size={17} className="text-emerald-400" /> Approved operational baseline</span>
          <strong className="text-emerald-400">Approved</strong>
        </div>
      </div>
    </section>
  );
}
