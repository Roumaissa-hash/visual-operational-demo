import { CheckCircle2, CircleAlert } from "lucide-react";

export default function AnalysisResult({ result }) {
  if (!result) return null;
  const stable = result.status === "Stable";
  const rows = [
    ["Zone", `${result.zone_id} - ${result.zone_name}`],
    ["Status", result.status],
    ["Deviation Type", result.deviation_type],
    ["Severity", result.severity],
    ["Compliance Score", `${result.compliance_score}%`],
    ["Approved Baseline Rule Applied", result.baseline_rule || "Walkway must remain clear"],
    ["Changed Regions", result.changed_regions?.length ?? 0],
    ["Changed Area", `${result.changed_area_percentage ?? 0}%`],
  ];

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-3">
        {stable ? <CheckCircle2 className="text-emerald-400" /> : <CircleAlert className="text-red-400" />}
        <div><p className="eyebrow">Latest Assessment</p><h2 className="mt-1 font-bold">Analysis Result</h2></div>
      </div>
      <div className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => <div key={label} className="flex justify-between border-b border-line pb-2"><span className="text-slate-500">{label}</span><strong className="text-right">{value}</strong></div>)}
      </div>
    </section>
  );
}
