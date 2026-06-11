import { useEffect, useMemo, useState } from "react";
import AlertsPanel from "./components/AlertsPanel";
import AnalysisResult from "./components/AnalysisResult";
import BaselineManagement from "./components/BaselineManagement";
import ComplianceTrend from "./components/ComplianceTrend";
import DeviationHistory from "./components/DeviationHistory";
import Header from "./components/Header";
import ImageViewer from "./components/ImageViewer";
import KpiCard from "./components/KpiCard";
import UploadPanel from "./components/UploadPanel";
import ZoneCard from "./components/ZoneCard";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const HISTORY_KEY = "visual_operational_deviation_history";
const HISTORY_LIMIT = 20;

function apiAssetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}/${path.replace(/^\/+/, "")}`;
}

function metricsFor(result) {
  if (!result) return { score: 95, fiveS: 90, waste: 12, weight: 0, critical: 0, baseline: "Stable" };
  const wasteMap = { "Clear Walkway": 12, "Blocked Walkway": 55 };
  const weightMap = { "Clear Walkway": 0, "Blocked Walkway": 5 };
  return {
    score: result.compliance_score,
    fiveS: Math.max(0, result.compliance_score - 5),
    waste: wasteMap[result.deviation_type] ?? 25,
    weight: weightMap[result.deviation_type] ?? 1,
    critical: result.severity === "High" || result.severity === "Critical" ? 1 : 0,
    baseline: result.status === "Stable" ? "Stable" : "Drifting",
  };
}

export default function App() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [baselineFile, setBaselineFile] = useState(null);
  const [baselineLoading, setBaselineLoading] = useState(false);
  const [baseline, setBaseline] = useState({ exists: false, previewUrl: "" });
  const [history, setHistory] = useState(loadHistory);
  const [notice, setNotice] = useState("");
  const metrics = useMemo(() => metricsFor(result), [result]);

  useEffect(() => () => previewUrl?.startsWith("blob:") && URL.revokeObjectURL(previewUrl), [previewUrl]);
  useEffect(() => {
    loadBaseline();
  }, []);

  const loadBaseline = async () => {
    try {
      const response = await fetch(`${API_URL}/baseline`);
      const data = await readJson(response);
      if (!response.ok) throw new Error(data?.detail || "Could not load baseline status.");
      if (!data) throw new Error("The baseline service returned an invalid response.");
      setBaseline({
        exists: data.exists,
        previewUrl: data.exists ? `${apiAssetUrl(data.baseline_url)}?t=${Date.now()}` : "",
      });
    } catch (error) {
      setNotice(error.message || "Could not connect to the baseline service.");
    }
  };

  const selectFile = (nextFile) => {
    if (!nextFile) return;
    if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setResult(null);
    setNotice("");
  };

  const loadSample = async (path) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sample-images/${path}`);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!blob.type.startsWith("image/")) throw new Error();
      selectFile(new File([blob], path, { type: blob.type }));
    } catch {
      setNotice("Sample image not found. Please upload a test image.");
    }
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setNotice("");
    const formData = new FormData();
    formData.append("image", file);
    try {
      const response = await fetch(`${API_URL}/analyze`, { method: "POST", body: formData });
      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await response.json() : null;
      if (!response.ok) throw new Error(data?.error || data?.detail || "Analysis could not be completed.");
      if (!data) throw new Error("The analysis service returned an invalid response.");
      setResult(data);
      saveHistoryEvent(data);
    } catch (error) {
      setNotice(error.message || "Could not connect to the analysis service.");
    } finally {
      setLoading(false);
    }
  };

  const saveBaseline = async () => {
    if (!baselineFile) return;
    setBaselineLoading(true);
    setNotice("");
    const formData = new FormData();
    formData.append("file", baselineFile);
    try {
      const response = await fetch(`${API_URL}/baseline`, { method: "POST", body: formData });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data?.detail || "Baseline could not be saved.");
      if (!data) throw new Error("The baseline service returned an invalid response.");
      setBaseline({ exists: true, previewUrl: `${apiAssetUrl(data.baseline_url)}?t=${Date.now()}` });
      setBaselineFile(null);
      setResult(null);
      setNotice("Approved baseline reference updated successfully.");
    } catch (error) {
      setNotice(error.message || "Could not save the baseline image.");
    } finally {
      setBaselineLoading(false);
    }
  };

  const deleteBaseline = async () => {
    setBaselineLoading(true);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/baseline`, { method: "DELETE" });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data?.detail || "Baseline could not be deleted.");
      if (!data) throw new Error("The baseline service returned an invalid response.");
      setBaseline({ exists: false, previewUrl: "" });
      setBaselineFile(null);
      setResult(null);
      setNotice("Approved baseline reference reset successfully.");
    } catch (error) {
      setNotice(error.message || "Could not delete the baseline image.");
    } finally {
      setBaselineLoading(false);
    }
  };

  const saveHistoryEvent = (analysis) => {
    const event = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      timestamp: new Date().toISOString(),
      zone_id: analysis.zone_id || "102",
      zone_name: analysis.zone_name || "Storage",
      status: analysis.status,
      deviation_type: analysis.deviation_type,
      severity: analysis.severity,
      compliance_score: analysis.compliance_score,
      alert_generated: analysis.alert_generated,
      baseline_status: analysis.baseline_status || "Approved",
      baseline_version: analysis.baseline_version || "v1.0",
      baseline_rule: analysis.baseline_rule || "Walkway must remain clear",
      annotated_image_url: analysis.annotated_image_url,
    };
    setHistory((current) => {
      const next = [...current, event].slice(-HISTORY_LIMIT);
      persistHistory(next);
      return next;
    });
  };

  const clearHistory = () => {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Browser storage can be unavailable in strict privacy modes.
    }
    setHistory([]);
  };

  const displayImage = result ? apiAssetUrl(result.annotated_image_url) : previewUrl;

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-[1600px] px-5 py-6 md:px-8">
        {notice && <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-300">{notice}</div>}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KpiCard label="Operational Compliance Score" value={metrics.score} suffix="%" note="Zone 102 live assessment" tone="cyan" />
          <KpiCard label="5S Compliance" value={metrics.fiveS} suffix="%" note="Visual workplace standard" tone="green" />
          <KpiCard label="Waste Index" value={metrics.waste} note="Lower is better" tone="amber" />
          <KpiCard label="Accumulated Deviation Weight" value={metrics.weight.toFixed(1)} note="Current demo session" tone="violet" />
          <KpiCard label="Critical Deviations Open" value={metrics.critical} note="Requires review" tone={metrics.critical ? "red" : "green"} />
          <KpiCard label="Baseline Stability" value={metrics.baseline} note="Operational state" tone={metrics.baseline === "Stable" ? "green" : "amber"} />
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.65fr_0.9fr]">
          <div className="space-y-5"><ZoneCard result={result} /><ComplianceTrend history={history} /></div>
          <div className="space-y-5"><ImageViewer imageUrl={displayImage} analyzed={Boolean(result)} /><AnalysisResult result={result} /></div>
          <div className="space-y-5">
            <BaselineManagement baseline={baseline} selectedFile={baselineFile} loading={baselineLoading} onFile={setBaselineFile} onSave={saveBaseline} onDelete={deleteBaseline} />
            <UploadPanel file={file} loading={loading} onFile={selectFile} onAnalyze={analyze} onSample={loadSample} />
            <AlertsPanel result={result} />
            <DeviationHistory history={history} onClear={clearHistory} />
          </div>
        </section>
        <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-line pt-5 text-[11px] text-slate-600 sm:flex-row">
          <span>Visual Operational Excellence System - Zone 102 Storage</span>
          <span>Proof-of-concept visual compliance demo</span>
        </footer>
      </main>
    </div>
  );
}

async function readJson(response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : null;
}

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(stored) ? stored.slice(-HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

function persistHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Keep the live dashboard usable when browser storage is unavailable.
  }
}
