
"use client";

import { useCallback, useEffect, useState } from "react";
import "./penilaian.css";

type Result = {
  id: string;
  studentName: string;
  nis: string;
  className: string;
  subject: string;
  assessmentName: string;
  assessmentType: string;
  score: number;
  grade: string;
  status: string;
  createdAt: string;
};

type GradeScale = {
  grade: string;
  min: number;
  max: number;
};

type Data = {
  average: number;
  previousAverage: number;
  passingRate: number;
  total: number;
  distribution: { A: number; B: number; C: number; D: number };
};

const emptyForm = {
  studentName: "",
  nis: "",
  className: "",
  subject: "",
  assessmentName: "",
  assessmentType: "Ujian",
  score: "",
};

export default function PenilaianPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [stats, setStats] = useState<Data>({
    average: 0,
    previousAverage: 0,
    passingRate: 0,
    total: 0,
    distribution: { A: 0, B: 0, C: 0, D: 0 },
  });
  const [gradeScales, setGradeScales] = useState<GradeScale[]>([]);
  const [periods, setPeriods] = useState<string[]>([]);
  const [activePeriod, setActivePeriod] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [gradePeriod, setGradePeriod] = useState("Bulanan");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/penilaian");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal mengambil data");
      }

      setResults(data.results || []);
      setStats(data.stats);
      setGradeScales(data.settings.gradeScales || []);
      setPeriods(data.settings.periods || []);
      setActivePeriod(data.settings.activePeriod || "");
    } catch (error) {
      console.error(error);
      setMessage("Gagal memuat data penilaian. Periksa koneksi database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredResults = results.filter((item) => {
    const keyword = search.toLowerCase();
    return (
      item.studentName.toLowerCase().includes(keyword) ||
      item.subject.toLowerCase().includes(keyword) ||
      item.assessmentName.toLowerCase().includes(keyword)
    );
  });

  const saveSettings = async (payload: Record<string, unknown>) => {
    try {
      const response = await fetch("/api/admin/penilaian", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal menyimpan pengaturan");
      }

      setMessage("Pengaturan berhasil disimpan.");
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan"
      );
    }
  };

  const submitResult = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/penilaian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          score: Number(form.score),
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal menyimpan nilai");
      }

      setShowModal(false);
      setForm(emptyForm);
      setMessage("Nilai berhasil disimpan.");
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  };

  const updateScale = (
    index: number,
    field: "min" | "max",
    value: number
  ) => {
    setGradeScales((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const getBarHeight = (value: number) =>
    stats.total ? Math.max((value / stats.total) * 100, value ? 5 : 0) : 0;

  const previousChange = stats.average - stats.previousAverage;

  return (
    <main className="penilaian-page">
      <header className="penilaian-topbar">
        <label className="penilaian-search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari data penilaian..."
          />
        </label>

        <div className="penilaian-user">
          <span className="topbar-icon">♧</span>
          <span className="topbar-icon">⚙</span>
          <div>
            <strong>Admin Akademik</strong>
            <small>Profile</small>
          </div>
          <span className="user-avatar">A</span>
        </div>
      </header>

      {message && (
        <div className="penilaian-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <section className="penilaian-heading">
        <div>
          <h1>Manajemen Penilaian</h1>
          <p>
            Overview distribusi nilai global dan pengaturan parameter
            kriteria kelulusan minimal (KKM).
          </p>
        </div>

        <div className="penilaian-heading-actions">
          <div className="active-period">
            <span>PERIODE AKTIF</span>
            <strong>▣ {activePeriod || "Belum diatur"}</strong>
          </div>
          <button className="reset-btn" onClick={loadData}>
            ↻ Refresh Data
          </button>
        </div>
      </section>

      <section className="penilaian-overview">
        <div className="passing-card">
          <span className="penilaian-label">PASSING KKM RATE</span>
          <strong>{stats.passingRate}%</strong>
          <p>
            {previousChange >= 0 ? "+" : ""}
            {previousChange.toFixed(1)} poin dari rata-rata periode pembanding
          </p>
          <div className="passing-progress">
            <span style={{ width: `${stats.passingRate}%` }} />
          </div>
          <div className="passing-watermark">⚙</div>
        </div>

        <div className="grade-distribution">
          <div className="distribution-heading">
            <h3>Distribusi Grade Global</h3>
            <div>
              <button
                className={gradePeriod === "Bulanan" ? "selected" : ""}
                onClick={() => setGradePeriod("Bulanan")}
              >
                Bulanan
              </button>
              <button
                className={gradePeriod === "Semester" ? "selected" : ""}
                onClick={() => setGradePeriod("Semester")}
              >
                Semester
              </button>
            </div>
          </div>

          <div className="grade-chart">
            {(["A", "B", "C", "D"] as const).map((grade) => (
              <div className="grade-column" key={grade}>
                <div className="grade-bar-track">
                  <span
                    className={`grade-bar grade-${grade.toLowerCase()}`}
                    style={{
                      height: `${getBarHeight(stats.distribution[grade])}%`,
                    }}
                  />
                </div>
                <strong>Grade {grade}</strong>
                <small>{stats.distribution[grade]} Siswa</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="penilaian-main-grid">
        <div className="recent-results">
          <div className="section-heading">
            <h3>Recent Kuis/Exam Results</h3>
            <button onClick={loadData}>Lihat Semua</button>
          </div>

          <div className="results-table-scroll">
            <table className="results-table">
              <thead>
                <tr>
                  <th>NAMA UJIAN</th>
                  <th>MATA PELAJARAN</th>
                  <th>AVG SCORE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="table-empty">
                      Memuat data...
                    </td>
                  </tr>
                ) : filteredResults.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="table-empty">
                      Belum ada data penilaian.
                    </td>
                  </tr>
                ) : (
                  filteredResults.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.assessmentName}</strong>
                        <small>
                          {item.studentName} · {item.className || "-"}
                        </small>
                        <small>{new Date(item.createdAt).toLocaleDateString("id-ID")}</small>
                      </td>
                      <td>
                        <span className="subject-tag">{item.subject}</span>
                      </td>
                      <td>
                        <strong className="score-value">{item.score}</strong>
                      </td>
                      <td>
                        <span
                          className={`result-status ${
                            item.status === "Published" ? "published" : "reviewing"
                          }`}
                        >
                          ● {item.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="penilaian-side-column">
          <div className="grade-scales-card">
            <h3>⚙ Grade Scales</h3>

            {gradeScales.map((scale, index) => (
              <div className="scale-item" key={scale.grade}>
                <div>
                  <strong>Grade {scale.grade}</strong>
                  <small>
                    Threshold: {scale.min} - {scale.max}
                  </small>
                </div>
                <button
                  title={`Edit grade ${scale.grade}`}
                  onClick={() => {
                    const minimum = window.prompt(
                      `Nilai minimum Grade ${scale.grade}`,
                      String(scale.min)
                    );
                    if (minimum === null) return;

                    const maximum = window.prompt(
                      `Nilai maksimum Grade ${scale.grade}`,
                      String(scale.max)
                    );
                    if (maximum === null) return;

                    updateScale(index, "min", Number(minimum));
                    updateScale(index, "max", Number(maximum));

                    const updated = gradeScales.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            min: Number(minimum),
                            max: Number(maximum),
                          }
                        : item
                    );

                    void saveSettings({ gradeScales: updated });
                  }}
                >
                  ✎
                </button>
              </div>
            ))}

            <button
              className="add-scale-btn"
              onClick={() => {
                const grade = window.prompt("Nama grade baru, contoh E");
                if (!grade) return;

                const min = Number(window.prompt("Nilai minimum", "0"));
                const max = Number(window.prompt("Nilai maksimum", "59"));

                if (
                  !Number.isFinite(min) ||
                  !Number.isFinite(max) ||
                  min < 0 ||
                  max > 100 ||
                  min > max
                ) {
                  setMessage("Rentang nilai grade tidak valid.");
                  return;
                }

                void saveSettings({
                  gradeScales: [
                    ...gradeScales,
                    { grade: grade.toUpperCase(), min, max },
                  ],
                });
              }}
            >
              + Add Custom Scale
            </button>
          </div>

          <div className="scoring-period-card">
            <h3>◉ Scoring Periods</h3>
            <label>
              CURRENT SEMESTER
              <select
                value={activePeriod}
                onChange={(e) => {
                  setActivePeriod(e.target.value);
                  void saveSettings({ activePeriod: e.target.value });
                }}
              >
                {periods.map((period) => (
                  <option key={period} value={period}>
                    {period}
                  </option>
                ))}
              </select>
            </label>
            <p>◉ Changing period will archive current grade view.</p>
            <button
              className="add-period-btn"
              onClick={() => {
                const period = window.prompt(
                  "Masukkan nama periode baru"
                );
                if (!period) return;

                void saveSettings({
                  periods: [...periods, period],
                  activePeriod: period,
                });
              }}
            >
              + Tambah Periode
            </button>
          </div>
        </div>
      </section>

      <button
        className="floating-add"
        onClick={() => setShowModal(true)}
        title="Input nilai baru"
      >
        +
      </button>

      {showModal && (
        <div className="penilaian-modal-backdrop">
          <form className="penilaian-modal" onSubmit={submitResult}>
            <div className="modal-heading">
              <div>
                <h2>Input Nilai</h2>
                <p>Masukkan hasil penilaian siswa.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <label>
              Nama siswa
              <input
                required
                value={form.studentName}
                onChange={(e) =>
                  setForm({ ...form, studentName: e.target.value })
                }
                placeholder="Nama lengkap siswa"
              />
            </label>

            <div className="modal-row">
              <label>
                NIS
                <input
                  value={form.nis}
                  onChange={(e) =>
                    setForm({ ...form, nis: e.target.value })
                  }
                  placeholder="Nomor induk"
                />
              </label>
              <label>
                Kelas
                <input
                  value={form.className}
                  onChange={(e) =>
                    setForm({ ...form, className: e.target.value })
                  }
                  placeholder="XI PPLG 1"
                />
              </label>
            </div>

            <label>
              Nama kuis/ujian
              <input
                required
                value={form.assessmentName}
                onChange={(e) =>
                  setForm({ ...form, assessmentName: e.target.value })
                }
                placeholder="Contoh: Ujian Praktik HTML"
              />
            </label>

            <div className="modal-row">
              <label>
                Mata pelajaran
                <input
                  required
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  placeholder="Pemrograman Web"
                />
              </label>
              <label>
                Jenis penilaian
                <select
                  value={form.assessmentType}
                  onChange={(e) =>
                    setForm({ ...form, assessmentType: e.target.value })
                  }
                >
                  <option>Ujian</option>
                  <option>Kuis</option>
                  <option>Praktik</option>
                  <option>Tugas</option>
                </select>
              </label>
            </div>

            <label>
              Nilai (0-100)
              <input
                required
                type="number"
                min="0"
                max="100"
                value={form.score}
                onChange={(e) =>
                  setForm({ ...form, score: e.target.value })
                }
                placeholder="Masukkan nilai"
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>
              <button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Nilai"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
