export default function KpiCard({ label, value, suffix = "", note, tone = "cyan" }) {
  const tones = {
    cyan: "from-cyan/20 text-cyan",
    green: "from-emerald-500/20 text-emerald-400",
    amber: "from-amber-500/20 text-amber-400",
    red: "from-red-500/20 text-red-400",
    violet: "from-violet-500/20 text-violet-400",
  };

  return (
    <article className="panel relative overflow-hidden p-4">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${tones[tone]} to-transparent`} />
      <p className="eyebrow min-h-7">{label}</p>
      <p className={`mt-3 text-3xl font-bold tracking-tight ${tones[tone].split(" ").at(-1)}`}>
        {value}
        <span className="ml-1 text-sm text-slate-500">{suffix}</span>
      </p>
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </article>
  );
}
