import { ChevronDown, ChevronUp, History, Trash2 } from "lucide-react";
import { useState } from "react";

export default function DeviationHistory({ history, onClear }) {
  const [open, setOpen] = useState(false);
  const events = [...history].reverse();

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <History className="text-violet-400" size={21} />
          <div>
            <p className="eyebrow">Continuous Monitoring</p>
            <h2 className="mt-1 font-bold">Deviation History</h2>
          </div>
        </div>
        <button onClick={() => setOpen((value) => !value)} className="rounded-lg border border-line bg-slate-950/30 p-2 text-slate-400 transition hover:border-cyan/40 hover:text-cyan" aria-label="Toggle deviation history">
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-slate-500">Last Analysis Events</p>
        <button disabled={history.length === 0} onClick={onClear} className="flex items-center gap-1.5 text-[11px] font-bold text-red-300 transition hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40">
          <Trash2 size={13} /> Clear History
        </button>
      </div>

      {open && (
        <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
          {events.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-slate-500">No analysis history yet.</p>
          ) : events.map((event) => (
            <article key={event.id} className="rounded-xl border border-line bg-slate-950/25 p-3 text-[11px]">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold text-slate-200">{event.zone_id} - {event.zone_name}</p><p className="mt-1 text-slate-500">{formatTimestamp(event.timestamp)}</p></div>
                <strong className="text-cyan">{event.compliance_score}%</strong>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge value={event.status} good={event.status === "Stable"} />
                <Badge value={event.deviation_type} good={event.deviation_type === "Clear Walkway"} />
                <Badge value={event.severity} good={event.severity === "Low"} />
                <Badge value={event.alert_generated ? "Alert" : "No Alert"} good={!event.alert_generated} />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function Badge({ value, good }) {
  return <span className={`rounded-full px-2 py-1 font-bold ${good ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-300"}`}>{value}</span>;
}

function formatTimestamp(timestamp) {
  return new Date(timestamp).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}
