
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./laporan.css";

type Department = {
  name: string;
  enrollments: number;
  completionRate: number;
  averageScore: number;
  status: string;
};

type LogItem = {
  title: string;
  detail: string;
  time: string;
  type: string;
};

type ReportData = {
  system: {
    database: string;
    responseTime: number;
  };
  engagement: {
    totalStudents: number;
    totalTeachers: number;
    assessmentCount: number;
  };
  academic: {
    totalStudents: number;
    completionRate: number;
    averageScore: number;
    departments: Department[];
  };
  logs: LogItem[];
};

const initialData: ReportData = {
  system: { database: "Checking", responseTime: 0 },
  engagement: {
    totalStudents: 0,
    totalTeachers: 0,
    assessmentCount: 0,
  },
  academic: {
    totalStudents: 0,
    completionRate: 0,
    averageScore: 0,
    departments: [],
  },
  logs: [],
};

export default function LaporanPage() {
  const [data, setData] = useState<ReportData>(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [reportType, setReportType] = useState("User Activity");
  const [period, setPeriod] = useState("all");

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/laporan", {
        method: "GET",
        cache: "no-store",
      });

      const responseText = await response.text();

      let result: any;

      try {
        result = JSON.parse(responseText);
      } catch {
        console.error("Respons API bukan JSON:", responseText);
        throw new Error(
          "API tidak mengirim JSON. Periksa file route.ts."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil laporan.");
      }

      setData({
        system: { ...initialData.system, ...result.system },
        engagement: {
          ...initialData.engagement,
          ...result.engagement,
        },
        academic: {
          ...initialData.academic,
          ...result.academic,
          departments: result.academic?.departments || [],
        },
        logs: result.logs || [],
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const departments = useMemo(() => {
    return data.academic.departments.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [data.academic.departments, search]);

  const exportCSV = () => {
    const header = [
      "Department",
      "Enrollments",
      "Completion Rate",
      "Average Grade",
      "Status",
    ];

    const rows = departments.map((item) => [
      item.name,
      item.enrollments,
      `${item.completionRate}%`,
      item.averageScore,
      item.status,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "laporan-akademik.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "laporan-luqman-lms.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  const buildReport = () => {
    if (reportType === "Exam Stats") {
      exportCSV();
    } else {
      exportJSON();
    }
  };

  const updatedAt = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <main className="report-page">
      <header className="report-header">
        <div className="report-heading">
          <h1>Reporting Center</h1>
          <p>
            Monitor aktivitas pengguna, kesehatan sistem, dan perkembangan
            akademik.
          </p>
        </div>

        <div className="report-header-actions">
          <label className="report-period">
            <span>▣</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              <option value="all">Semua Periode</option>
              <option value="month">30 Hari Terakhir</option>
              <option value="week">7 Hari Terakhir</option>
            </select>
          </label>

          <button className="report-filter-button" onClick={fetchReport}>
            ☰ Filters
          </button>

          <button
            className="report-icon-button"
            onClick={fetchReport}
            title="Refresh data"
          >
            ↻
          </button>

          <span className="report-avatar">A</span>
        </div>
      </header>

      {error && (
        <div className="report-error">
          <span>{error}</span>
          <button onClick={fetchReport}>Coba lagi</button>
        </div>
      )}

      <section className="report-overview">
        <article className="report-panel system-health">
          <div className="health-top">
            <div className="health-icon">✦</div>

            <span
              className={
                data.system.database === "Connected"
                  ? "health-badge connected"
                  : "health-badge"
              }
            >
              {loading ? "Checking" : data.system.database}
            </span>
          </div>

          <h2>System Health</h2>

          <p>
            Real-time status of server performance, database latency, and
            uptime monitoring.
          </p>

          <div className="health-line">
            <span>Database Status</span>
            <strong>{data.system.database}</strong>
          </div>

          <div className="health-line">
            <span>Response Time</span>
            <strong>{data.system.responseTime}ms</strong>
          </div>

          <div className="health-progress">
            <span />
          </div>

          <button
            className="button-green full-button"
            onClick={exportJSON}
          >
            ⇩ Export Report
          </button>
        </article>

        <article className="report-panel engagement-panel">
          <div className="panel-heading">
            <div>
              <h2>User Engagement Analytics</h2>
              <p>
                Tracking student and teacher activity across all modules.
              </p>
            </div>

            <button className="more-button" onClick={fetchReport}>
              ⋮
            </button>
          </div>

          <div className="engagement-grid">
            <div className="engagement-box">
              <span>REGISTERED STUDENTS</span>
              <strong>
                {data.engagement.totalStudents.toLocaleString("id-ID")}
              </strong>
              <small>Total siswa</small>

              <div className="chart-bars green-chart">
                {[35, 55, 43, 70, 58, 82, 66, 92].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>

            <div className="engagement-box">
              <span>TEACHERS</span>
              <strong>
                {data.engagement.totalTeachers.toLocaleString("id-ID")}
              </strong>
              <small>Total guru</small>

              <div className="chart-bars blue-chart">
                {[45, 62, 50, 76, 60, 86, 72, 95].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>

            <div className="engagement-box">
              <span>ASSESSMENTS</span>
              <strong>
                {data.engagement.assessmentCount.toLocaleString("id-ID")}
              </strong>
              <small>Data penilaian</small>

              <div className="chart-bars red-chart">
                {[30, 42, 58, 45, 70, 62, 83, 94].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>
          </div>

          <div className="engagement-actions">
            <button onClick={exportJSON}>JSON</button>
            <button onClick={exportCSV}>CSV</button>
            <button className="button-blue" onClick={exportCSV}>
              ▣ Detailed Report
            </button>
          </div>
        </article>
      </section>

      <section className="report-panel academic-panel">
        <div className="academic-heading">
          <div>
            <h2>Academic Summary</h2>
            <p>
              High-level overview of grade distribution and curriculum
              progress.
            </p>
          </div>

          <div className="academic-tools">
            <input
              type="search"
              placeholder="⌕ Search departments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button className="button-green" onClick={exportCSV}>
              ⇩ Export All
            </button>
          </div>
        </div>

        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>DEPARTMENT</th>
                <th>ENROLLMENTS</th>
                <th>COMPLETION RATE</th>
                <th>AVERAGE GRADE</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="table-message">
                    Memuat data laporan...
                  </td>
                </tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="table-message">
                    Belum ada data kelas yang tersedia.
                  </td>
                </tr>
              ) : (
                departments.map((item, index) => (
                  <tr key={item.name}>
                    <td>
                      <div className="department-cell">
                        <span
                          className={`department-avatar avatar-${index % 3}`}
                        >
                          {item.name.slice(0, 2).toUpperCase()}
                        </span>

                        <strong>{item.name}</strong>
                      </div>
                    </td>

                    <td>
                      {item.enrollments.toLocaleString("id-ID")} students
                    </td>

                    <td>
                      <div className="completion-cell">
                        <div className="completion-track">
                          <span
                            style={{ width: `${item.completionRate}%` }}
                          />
                        </div>

                        <strong>{item.completionRate}%</strong>
                      </div>
                    </td>

                    <td>
                      <strong>{item.averageScore.toFixed(2)} / 100</strong>
                    </td>

                    <td>
                      <span
                        className={`department-status ${
                          item.status === "On Track"
                            ? "status-on-track"
                            : item.status === "In Progress"
                            ? "status-progress"
                            : "status-attention"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="academic-footer">
          <span>Last updated: Today at {updatedAt}</span>

          <div>
            <button onClick={fetchReport}>‹</button>
            <button onClick={fetchReport}>›</button>
          </div>
        </div>
      </section>

      <section className="report-bottom">
        <article className="report-panel logs-panel">
          <h2>System Health Logs</h2>

          {data.logs.map((log, index) => (
            <div className="log-item" key={`${log.title}-${index}`}>
              <span className={`log-indicator log-${log.type}`} />

              <div>
                <strong>{log.title}</strong>
                <p>{log.detail}</p>
                <small>{log.time}</small>
              </div>
            </div>
          ))}

          {!loading && data.logs.length === 0 && (
            <p className="no-logs">Belum ada log sistem.</p>
          )}

          <button className="view-logs" onClick={fetchReport}>
            View All System Logs
          </button>
        </article>

        <article className="report-panel custom-report-panel">
          <div className="custom-decoration">▥</div>

          <h2>Generate Custom Report</h2>

          <p>
            Mix and match metrics to create a bespoke report for executive
            stakeholders.
          </p>

          <div className="report-options">
            {["User Activity", "Financials", "Exam Stats", "More"].map(
              (option) => (
                <button
                  key={option}
                  className={reportType === option ? "selected" : ""}
                  onClick={() => setReportType(option)}
                >
                  {option === "User Activity"
                    ? "♧"
                    : option === "Financials"
                    ? "▤"
                    : option === "Exam Stats"
                    ? "▣"
                    : "+"}{" "}
                  {option}
                </button>
              )
            )}
          </div>

          <div className="build-report-row">
            <button onClick={buildReport}>＋ Build Report</button>
            <span>Scheduled reports: 4 Active</span>
          </div>
        </article>
      </section>
    </main>
  );
}
