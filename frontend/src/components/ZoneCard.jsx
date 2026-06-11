import { Boxes, MapPin } from "lucide-react";

export default function ZoneCard({ result }) {
  const stable = !result || result.status === "Stable";
  const score = result?.compliance_score ?? 95;

  return (
    <section className="panel p-5">
      <div className="flex items-start justify-between">
        <div className="flex gap-3">
          <div className="rounded-xl bg-cyan/10 p-3 text-cyan"><Boxes size={22} /></div>
          <div>
            <p className="eyebrow">Zone Compliance Overview</p>
            <h2 className="mt-1 text-lg font-bold">Zone 102 - Storage</h2>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${stable ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
          {result?.status ?? "Stable"}
        </span>
      </div>
      <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-[7px] border-cyan/20 bg-slate-950/30">
          <span className="text-2xl font-bold text-cyan">{score}</span>
        </div>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-line pb-2"><span className="text-slate-500">Deviation</span><strong>{result?.deviation_type ?? "None detected"}</strong></div>
          <div className="flex justify-between border-b border-line pb-2"><span className="text-slate-500">Severity</span><strong>{result?.severity ?? "Low"}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Area</span><strong className="flex items-center gap-1"><MapPin size={13} /> Storage</strong></div>
        </div>
      </div>
    </section>
  );
}
