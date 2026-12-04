
"use client";

import { useCallback, useEffect, useState } from "react";
import "./monitoring.css";

type Assignment = {
  id: string;
  title: string;
  teacherName: string;
  teacherSubject: string;
  courseName: string;
  grade: string;
  deadline: string | null;
  submittedCount: number;
  totalStudents: number;
  status: "Aktif" | "Selesai" | "Draft";
  instructions: string;
  attachments: string[];
};

type AssignmentStats = {
  totalAssignments: number;
  activeAssignments: number;
  submissionHealth: number;
  averageRate: number;
  totalSubmitted: number;
  totalExpected: number;
};

type ApiResponse = {
  success: boolean;
  message?: string;
  stats?: AssignmentStats;
  recentAssignments?: Assignment[];
};

const emptyStats: AssignmentStats = {
  totalAssignments: 0,
  activeAssignments: 0,
  submissionHealth: 0,
  averageRate: 0,
  totalSubmitted: 0,
  totalExpected: 0,
};

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export default function MonitoringTugasPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [stats, setStats] = useState<AssignmentStats>(emptyStats);
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [auditMessage, setAuditMessage] = useState("");

  const loadAssignments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/tugas", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data tugas.");
      }

      const data = result.recentAssignments || [];

      setAssignments(data);
      setStats(result.stats || emptyStats);

      setSelected((current) => {
        if (!current) return data[0] || null;
        return data.find((item) => item.id === current.id) || data[0] || null;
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
    void loadAssignments();
  }, [loadAssignments]);

  const filteredAssignments = assignments.filter((item) => {
    const keyword = search.toLowerCase();

    return (
      item.title.toLowerCase().includes(keyword) ||
      item.teacherName.toLowerCase().includes(keyword) ||
      item.courseName.toLowerCase().includes(keyword) ||
      item.grade.toLowerCase().includes(keyword)
    );
  });

  const selectedRate =
    selected && selected.totalStudents > 0
      ? (selected.submittedCount / selected.totalStudents) * 100
      : 0;

  function runAudit() {
    if (!selected) {
      setAuditMessage("Pilih tugas terlebih dahulu.");
      return;
    }

    setChecking(true);
    setAuditMessage("");

    const issues: string[] = [];

    if (!selected.title.trim()) issues.push("Judul tugas belum diisi.");
    if (!selected.teacherName.trim()) issues.push("Nama guru belum tersedia.");
    if (!selected.courseName.trim()) issues.push("Mata pelajaran belum tersedia.");
    if (!selected.instructions.trim()) issues.push("Instruksi tugas belum diisi.");
    if (!selected.deadline) issues.push("Deadline belum tersedia.");
    if (selected.totalStudents < selected.submittedCount) {
      issues.push("Jumlah pengumpulan melebihi jumlah siswa.");
    }

    window.setTimeout(() => {
      setAuditMessage(
        issues.length > 0
          ? `Ditemukan ${issues.length} hal yang perlu diperiksa:\n${issues.join("\n")}`
          : "Pemeriksaan dasar selesai. Tidak ditemukan masalah pada data tugas yang diperiksa."
      );

      setChecking(false);
    }, 400);
  }

  return (
    <main className="monitor-page">
      <header className="monitor-header">
        <div className="monitor-heading">
          <div className="monitor-eyebrow">ADMINISTRATOR / AKADEMIK</div>
          <h1>Assignment Monitoring</h1>
          <p>Pantau tugas, pengumpulan siswa, dan kualitas pembelajaran.</p>
        </div>

        <div className="monitor-header-actions">
          <div className="monitor-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search assignments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button className="monitor-icon-button" type="button" aria-label="Notifikasi">
            ♧
          </button>

          <div className="monitor-admin">
            <div>
              <strong>Admin Luqman</strong>
              <small>SYSTEM ADMINISTRATOR</small>
            </div>
            <div className="monitor-admin-avatar">A</div>
          </div>
        </div>
      </header>

      {error && (
        <div className="monitor-error">
          <span>{error}</span>
          <button type="button" onClick={() => void loadAssignments()}>
            Coba lagi
          </button>
        </div>
      )}

      <section className="monitor-stats">
        <article className="monitor-stat-card">
          <div className="monitor-stat-top">
            <span>ACTIVE ASSIGNMENTS</span>
            <span className="monitor-stat-icon green">▣</span>
          </div>

          <h2>{loading ? "..." : formatNumber(stats.activeAssignments)}</h2>
          <p className="monitor-stat-foot">
            Dari {formatNumber(stats.totalAssignments)} total tugas
          </p>
          <div className="monitor-stat-decoration">▤</div>
        </article>

        <article className="monitor-stat-card">
          <div className="monitor-stat-top">
            <span>SUBMISSION HEALTH</span>
            <span className="monitor-status-pill">System Stable</span>
          </div>

          <h3>{loading ? "..." : `${stats.submissionHealth.toFixed(1)}%`}</h3>
          <p className="monitor-stat-foot">
            {formatNumber(stats.totalSubmitted)} dari{" "}
            {formatNumber(stats.totalExpected)} pengumpulan
          </p>

          <div className="monitor-progress">
            <div
              style={{
                width: `${Math.min(100, stats.submissionHealth)}%`,
              }}
            />
          </div>
        </article>

        <article className="monitor-stat-card">
          <div className="monitor-stat-top">
            <span>AVG. RATE</span>
            <span className="monitor-stat-icon blue">◷</span>
          </div>

          <h2>{loading ? "..." : `${stats.averageRate.toFixed(1)}%`}</h2>
          <p className="monitor-stat-foot">Rata-rata pengumpulan tugas</p>

          <div className="monitor-progress">
            <div
              className="blue-progress"
              style={{
                width: `${Math.min(100, stats.averageRate)}%`,
              }}
            />
          </div>
        </article>
      </section>

      <section className="monitor-main-grid">
        <article className="monitor-card monitor-recent">
          <div className="monitor-card-heading">
            <div>
              <h2><span>▣</span> Recent Assignments</h2>
              <p>Daftar tugas terbaru yang tersimpan di database.</p>
            </div>

            <button
              type="button"
              className="monitor-refresh"
              onClick={() => void loadAssignments()}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="monitor-table-scroll">
            <table className="monitor-table">
              <thead>
                <tr>
                  <th>TEACHER / COURSE</th>
                  <th>ASSIGNMENT TITLE</th>
                  <th>DEADLINE</th>
                  <th>SUBMISSION</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="monitor-empty">
                      Memuat data dari database...
                    </td>
                  </tr>
                ) : filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="monitor-empty">
                      Tidak ada tugas yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((item) => {
                    const rate =
                      item.totalStudents > 0
                        ? (item.submittedCount / item.totalStudents) * 100
                        : 0;

                    return (
                      <tr
                        key={item.id}
                        className={
                          selected?.id === item.id ? "selected-row" : ""
                        }
                        onClick={() => {
                          setSelected(item);
                          setAuditMessage("");
                        }}
                      >
                        <td>
                          <div className="monitor-teacher">
                            <div className="monitor-teacher-avatar">
                              {item.teacherName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <strong>{item.teacherName}</strong>
                              <small>
                                {item.courseName}
                                {item.grade ? ` • ${item.grade}` : ""}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td className="monitor-title-cell">
                          {item.title}
                        </td>

                        <td>{formatDate(item.deadline)}</td>

                        <td>
                          <div className="monitor-submission">
                            <span>
                              {item.submittedCount}/{item.totalStudents}
                            </span>
                            <div className="monitor-mini-progress">
                              <div
                                className={rate < 50 ? "low" : ""}
                                style={{ width: `${Math.min(rate, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`monitor-status ${item.status.toLowerCase()}`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="monitor-table-footer">
            Menampilkan {filteredAssignments.length} dari{" "}
            {assignments.length} tugas
          </div>
        </article>

        <aside className="monitor-card monitor-audit">
          <div className="monitor-card-heading">
            <div>
              <h2><span>◉</span> Quick Audit View</h2>
              <p>Detail tugas yang dipilih.</p>
            </div>
          </div>

          {!selected ? (
            <div className="monitor-audit-empty">
              <div className="monitor-audit-empty-icon">⌕</div>
              <strong>Belum ada tugas dipilih</strong>
              <p>Pilih salah satu tugas pada tabel untuk melihat detail.</p>
            </div>
          ) : (
            <div className="monitor-audit-detail">
              <div className="monitor-audit-label">ASSIGNMENT TITLE</div>
              <h3>{selected.title}</h3>

              <div className="monitor-detail-row">
                <span>Guru</span>
                <strong>{selected.teacherName}</strong>
              </div>

              <div className="monitor-detail-row">
                <span>Mata pelajaran</span>
                <strong>{selected.courseName}</strong>
              </div>

              <div className="monitor-detail-row">
                <span>Kelas</span>
                <strong>{selected.grade || "-"}</strong>
              </div>

              <div className="monitor-detail-row">
                <span>Deadline</span>
                <strong>{formatDate(selected.deadline)}</strong>
              </div>

              <div className="monitor-detail-row">
                <span>Status</span>
                <strong>{selected.status}</strong>
              </div>

              <div className="monitor-detail-submission">
                <div>
                  <span>Pengumpulan</span>
                  <strong>
                    {selected.submittedCount}/{selected.totalStudents}
                  </strong>
                </div>
                <div className="monitor-progress">
                  <div style={{ width: `${Math.min(selectedRate, 100)}%` }} />
                </div>
              </div>

              <div className="monitor-instructions">
                <span>INSTRUCTIONS</span>
                <p>{selected.instructions || "Belum ada instruksi tugas."}</p>
              </div>

              <div className="monitor-attachments">
                <span>ATTACHMENTS</span>
                {selected.attachments.length > 0 ? (
                  selected.attachments.map((file, index) => (
                    <div key={`${file}-${index}`}>📎 {file}</div>
                  ))
                ) : (
                  <p>Tidak ada lampiran.</p>
                )}
              </div>
            </div>
          )}
        </aside>
      </section>

      <section className="monitor-bottom">
        <div className="monitor-compliance">
          <div className="monitor-compliance-icon">✧</div>
          <div>
            <strong>AI Compliance Check</strong>
            <p>
              Pemeriksaan dasar kelengkapan data tugas. Hasilnya bukan
              penilaian AI atau verifikasi isi lampiran.
            </p>
          </div>
          <button
            type="button"
            onClick={runAudit}
            disabled={checking || !selected}
          >
            {checking ? "Memeriksa..." : "Jalankan Pemeriksaan"}
          </button>
        </div>

        {auditMessage && (
          <div className="monitor-audit-result">
            <strong>Hasil pemeriksaan</strong>
            <p>{auditMessage}</p>
          </div>
        )}
      </section>
    </main>
  );
}
