import { Activity } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function ComplianceTrend({ history }) {
  const data = history.map((event) => ({
    ...event,
    time: formatTime(event.timestamp),
  }));

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-3">
        <Activity className="text-cyan" size={21} />
        <div>
          <p className="eyebrow">Continuous Monitoring</p>
          <h2 className="mt-1 font-bold">Compliance Trend</h2>
          <p className="mt-1 text-xs text-slate-500">Score over time</p>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-line bg-slate-950/20 px-4 py-8 text-center text-xs leading-5 text-slate-500">
          No analysis history yet. Run image analysis to generate trend.
        </div>
      ) : (
        <div className="mt-5 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid stroke="#1d3043" strokeDasharray="3 3" />
              <XAxis dataKey="time" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: "#0b1726", border: "1px solid #1d3043", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "#94a3b8" }}
              />
              <Line type="monotone" dataKey="compliance_score" name="Compliance Score" stroke="#36c5f0" strokeWidth={3} dot={{ fill: "#36c5f0", r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
