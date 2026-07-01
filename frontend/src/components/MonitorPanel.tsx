"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Bell, Play, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Project } from "@/lib/types";

interface MonitorAlert {
  id: string;
  projectId: string;
  severity: string;
  alertType: string;
  message: string;
  acknowledged: boolean;
  createdAt: string;
}

interface MonitorConfig {
  enabled: boolean;
  intervalHours: number;
  baselineRiskScore?: number;
  baselineScanScore?: number;
  nextRunAt?: string;
}

interface MonitorPanelProps {
  projects: Project[];
  authed: boolean;
}

export default function MonitorPanel({ projects, authed }: MonitorPanelProps) {
  const [alerts, setAlerts] = useState<MonitorAlert[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [config, setConfig] = useState<MonitorConfig | null>(null);
  const [intervalHours, setIntervalHours] = useState(24);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authed) void loadAlerts();
  }, [authed]);

  useEffect(() => {
    if (authed && selectedProject) void loadConfig(selectedProject);
  }, [authed, selectedProject]);

  const loadAlerts = async () => {
    const res = await apiFetch("/monitoring/alerts");
    if (res.ok) setAlerts(await res.json());
  };

  const loadConfig = async (projectId: string) => {
    const res = await apiFetch(`/monitoring/projects/${projectId}`);
    if (res.ok) {
      const data = await res.json();
      setConfig(data);
      setIntervalHours(data.intervalHours ?? 24);
    }
  };

  const enableMonitoring = async () => {
    if (!selectedProject) return;
    const res = await apiFetch(`/monitoring/projects/${selectedProject}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enabled: true,
        intervalHours,
        resetBaseline: true,
      }),
    });
    if (res.ok) {
      setConfig(await res.json());
      setMessage("Monitoring agent enabled with current scores as baseline");
    }
  };

  const runCheck = async () => {
    if (!selectedProject) return;
    const res = await apiFetch(`/monitoring/projects/${selectedProject}/check`, {
      method: "POST",
    });
    if (res.ok) {
      const newAlerts = await res.json();
      setMessage(
        newAlerts.length
          ? `${newAlerts.length} drift alert(s) detected`
          : "No drift detected"
      );
      await loadAlerts();
    }
  };

  const acknowledge = async (alertId: string) => {
    await apiFetch(`/monitoring/alerts/${alertId}/acknowledge`, { method: "POST" });
    await loadAlerts();
  };

  if (!authed) {
    return null;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-black uppercase tracking-wide text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-400" /> Continuous Monitoring Agent
        </h2>
        <p className="text-white/50 text-xs mt-2 max-w-2xl">
          Watches risk and compliance scan scores for drift against baselines. Scheduled checks
          run in the background; trigger a manual check anytime.
        </p>
      </div>

      {message && <p className="text-indigo-300 text-sm">{message}</p>}

      <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
          Configure Monitor
        </h3>
        <select
          className="w-full bg-white/5 border border-white/10 px-4 py-2 text-sm text-white"
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
        >
          <option value="">Select project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.projectName}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <label className="text-xs text-white/60">Check every</label>
          <input
            type="number"
            min={1}
            max={168}
            value={intervalHours}
            onChange={(e) => setIntervalHours(Number(e.target.value))}
            className="w-20 bg-white/5 border border-white/10 px-2 py-1 text-sm"
          />
          <span className="text-xs text-white/60">hours</span>
        </div>
        {config && (
          <p className="text-[10px] font-mono text-white/40">
            Baseline risk: {config.baselineRiskScore ?? "n/a"} · scan:{" "}
            {config.baselineScanScore ?? "n/a"} ·{" "}
            {config.enabled ? "ENABLED" : "disabled"}
          </p>
        )}
        <div className="flex gap-3">
          <button
            onClick={enableMonitoring}
            disabled={!selectedProject}
            className="bg-indigo-600 px-4 py-2 text-xs font-black uppercase disabled:opacity-40"
          >
            Enable / Reset Baseline
          </button>
          <button
            onClick={runCheck}
            disabled={!selectedProject}
            className="bg-white/10 px-4 py-2 text-xs font-black uppercase flex items-center gap-2 disabled:opacity-40"
          >
            <Play className="w-3 h-3" /> Run Check Now
          </button>
          <button
            onClick={loadAlerts}
            className="bg-white/5 px-4 py-2 text-xs font-black uppercase flex items-center gap-2"
          >
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
      </section>

      <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white/40 flex items-center gap-2">
          <Bell className="w-4 h-4" /> Drift Alerts
        </h3>
        {alerts.length === 0 && (
          <p className="text-white/40 text-xs">No alerts yet. Enable monitoring on a project.</p>
        )}
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-4 border ${
              alert.severity === "critical"
                ? "border-red-500/30 bg-red-500/5"
                : "border-amber-500/30 bg-amber-500/5"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase text-white/50 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {alert.alertType} · {alert.severity}
                </span>
                <p className="text-xs text-white/80 mt-1">{alert.message}</p>
              </div>
              {!alert.acknowledged && (
                <button
                  onClick={() => acknowledge(alert.id)}
                  className="text-[10px] font-black uppercase text-indigo-400 shrink-0"
                >
                  Ack
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
