import { Activity, ChevronDown, Radio } from "lucide-react";

function Filter({ label, value }) {
  return (
    <div className="flex min-w-40 items-center justify-between gap-5 rounded-xl border border-line bg-slate-950/30 px-4 py-2.5">
      <div>
        <p className="eyebrow">{label}</p>
        <p className="mt-1 text-sm font-semibold text-slate-200">{value}</p>
      </div>
      <ChevronDown size={15} className="text-slate-500" />
    </div>
  );
}

export default function Header() {
  return (
    <header className="border-b border-line bg-[#081422]/80 px-5 py-5 backdrop-blur md:px-8">
      <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div className="flex items-center gap-4">
          <div className="rounded-xl border border-cyan/20 bg-cyan/10 p-3 text-cyan">
            <Activity size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white md:text-2xl">
                Visual Operational Excellence System
              </h1>
              <span className="hidden rounded-full bg-cyan/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan sm:inline">
                YOLO Demo
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              AI-powered visual compliance and deviation intelligence
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Filter label="Date Range" value="Demo Mode" />
          <Filter label="Zone" value="Zone 102" />
          <Filter label="Shift" value="Demo" />
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 text-xs font-bold text-emerald-400">
            <Radio size={14} /> SYSTEM LIVE
          </div>
        </div>
      </div>
    </header>
  );
}
