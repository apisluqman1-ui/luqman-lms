
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type DashboardData = {
  siswa: {
    id: string;
    nama: string;
    email: string;
    kelas: string;
    jurusan: string;
  };
  mataPelajaran: {
    id: string;
    nama: string;
    kode?: string;
    warna?: string;
    progress: number;
  }[];
  tugas: {
    id: string;
    judul: string;
    deskripsi?: string;
    mapel: string;
    deadline: string;
    status?: string;
  }[];
  materi: {
    id: string;
    judul: string;
    topik?: string;
    tipe?: string;
    fileUrl?: string;
    mapel: string;
    tanggal?: string;
  }[];
  nilai: {
    id: string;
    tugas?: number;
    kuis?: number;
    ujianTengah?: number;
    mapel: string;
    tanggal?: string;
  }[];
  statistik: {
    hari: string;
    aktivitas: number;
  }[];
  ringkasan: {
    jumlahMapel: number;
    jumlahTugas: number;
    jumlahMateri: number;
    jumlahNilai: number;
  };
};

function formatTanggal(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatNilai(item: DashboardData["nilai"][number]) {
  const values = [
    item.tugas,
    item.kuis,
    item.ujianTengah,
  ].filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value)
  );

  if (values.length === 0) return "-";

  const average =
    values.reduce((total, value) => total + value, 0) / values.length;

  return `${Math.round(average)}/100`;
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";

  return "Selamat malam";
}

function getSubjectIcon(index: number) {
  const icons = ["Σ", "▣", "⚗", "▤", "✎", "◎"];
  return icons[index % icons.length];
}

function getSubjectColor(warna?: string, index = 0) {
  const allowedColors = ["green", "blue", "red"];

  if (warna && allowedColors.includes(warna.toLowerCase())) {
    return warna.toLowerCase();
  }

  return ["green", "blue", "red"][index % 3];
}

function isDashboardData(value: unknown): value is DashboardData {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.siswa === "object" &&
    item.siswa !== null &&
    Array.isArray(item.mataPelajaran) &&
    Array.isArray(item.tugas) &&
    Array.isArray(item.materi) &&
    Array.isArray(item.nilai) &&
    Array.isArray(item.statistik) &&
    typeof item.ringkasan === "object" &&
    item.ringkasan !== null
  );
}

export default function SiswaDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/siswa/dashboard", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const contentType = response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          "API dashboard tidak mengirim JSON. Periksa route app/api/siswa/dashboard/route.ts."
        );
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || `Gagal mengambil data. Status: ${response.status}`
        );
      }

      if (result.success === false) {
        throw new Error(
          result.message || "Data dashboard tidak dapat dimuat."
        );
      }

      // Mendukung dua format respons:
      // { success: true, data: {...} }
      // atau { success: true, siswa: {...}, ... }
      const dashboard = isDashboardData(result.data)
        ? result.data
        : isDashboardData(result)
          ? result
          : null;

      if (!dashboard) {
        throw new Error(
          "Format data API tidak sesuai dengan struktur dashboard siswa."
        );
      }

      setData(dashboard);
    } catch (err) {
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const progressAkademik = useMemo(() => {
    if (!data || data.mataPelajaran.length === 0) return 0;

    const total = data.mataPelajaran.reduce(
      (sum, mapel) => sum + (Number(mapel.progress) || 0),
      0
    );

    return Math.round(total / data.mataPelajaran.length);
  }, [data]);

  const maksimumAktivitas = useMemo(() => {
    if (!data || data.statistik.length === 0) return 1;

    return Math.max(
      1,
      ...data.statistik.map((item) => Number(item.aktivitas) || 0)
    );
  }, [data]);

  if (loading) {
    return (
      <div className="siswa-dashboard-content">
        <div className="siswa-loading">
          <div className="siswa-spinner" />
          <p>Memuat dashboard siswa...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="siswa-dashboard-content">
        <div className="siswa-error">
          <h2>Dashboard belum dapat dimuat</h2>
          <p>{error}</p>
          <button type="button" onClick={loadDashboard}>
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const namaSiswa = data.siswa.nama || "Siswa";

  const inisial = namaSiswa
    .trim()
    .split(/\s+/)
    .map((kata) => kata[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="siswa-dashboard-content">
      {/* BANNER SELAMAT DATANG */}
      <section className="siswa-welcome">
        <div className="siswa-welcome-content">
          <h2>
            {getGreeting()}, {namaSiswa}! 👋
          </h2>

          <p>
            Pantau mata pelajaran, tugas, materi, dan perkembangan
            belajarmu melalui dashboard Luqman LMS.
          </p>
        </div>

        <div className="welcome-progress">
          <div className="welcome-progress-info">
            <span>Progress akademik</span>
            <strong>{progressAkademik}%</strong>
          </div>

          <div
            className="welcome-progress-track"
            role="progressbar"
            aria-valuenow={progressAkademik}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${progressAkademik}%` }} />
          </div>
        </div>
      </section>

      {/* GRID DASHBOARD */}
      <div className="siswa-dashboard-grid">
        {/* KOLOM KIRI */}
        <div className="siswa-left-column">
          {/* MATA PELAJARAN */}
          <section className="siswa-panel">
            <div className="siswa-panel-heading">
              <h2>Mata Pelajaran Aktif</h2>
              <Link href="/siswa/mapel">Lihat Semua</Link>
            </div>

            {data.mataPelajaran.length === 0 ? (
              <div className="siswa-empty">
                Belum ada mata pelajaran yang tersedia.
              </div>
            ) : (
              <div className="siswa-subject-grid">
                {data.mataPelajaran.slice(0, 4).map((mapel, index) => (
                  <article className="siswa-subject-card" key={mapel.id}>
                    <div
                      className={`siswa-subject-icon ${getSubjectColor(
                        mapel.warna,
                        index
                      )}`}
                    >
                      {getSubjectIcon(index)}
                    </div>

                    <span className="siswa-subject-percent">
                      {mapel.progress}% Selesai
                    </span>

                    <h3>{mapel.nama}</h3>
                    <p>Kode: {mapel.kode || "-"}</p>

                    <div className="siswa-progress">
                      <span
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, Number(mapel.progress) || 0)
                          )}%`,
                        }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* MATERI TERBARU */}
          <section className="siswa-panel siswa-material-panel">
            <div className="siswa-panel-heading">
              <h2>Materi Terbaru</h2>
              <Link href="/siswa/materi">Lihat Semua</Link>
            </div>

            {data.materi.length === 0 ? (
              <div className="siswa-empty">
                Belum ada materi yang tersedia.
              </div>
            ) : (
              <div className="siswa-material-grid">
                {data.materi.slice(0, 3).map((materi) => (
                  <article className="siswa-material-card" key={materi.id}>
                    <div className="siswa-material-image">
                      <div className="siswa-material-placeholder">
                        {materi.tipe?.toUpperCase() || "MATERI"}
                      </div>

                      <span>{materi.tipe || "FILE"}</span>
                    </div>

                    <div className="siswa-material-info">
                      <small>{materi.mapel}</small>
                      <strong>{materi.judul}</strong>

                      {materi.fileUrl ? (
                        <a
                          href={materi.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Buka materi
                        </a>
                      ) : (
                        <small>File belum tersedia</small>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* KOLOM KANAN */}
        <div className="siswa-right-column">
          {/* TUGAS MENDATANG */}
          <section className="siswa-panel">
            <div className="siswa-panel-heading">
              <h2>Tugas Mendatang</h2>
            </div>

            {data.tugas.length === 0 ? (
              <div className="siswa-empty">
                Tidak ada tugas mendatang.
              </div>
            ) : (
              <div className="siswa-task-list">
                {data.tugas.slice(0, 3).map((tugas, index) => (
                  <article className="siswa-task-item" key={tugas.id}>
                    <div
                      className={`siswa-task-dot ${
                        index === 1 ? "blue" : "red"
                      }`}
                    />

                    <div className="siswa-task-detail">
                      <strong>{tugas.judul}</strong>
                      <small>{tugas.mapel}</small>
                      <small>
                        Tenggat: {formatTanggal(tugas.deadline)}
                      </small>
                    </div>

                    <span className="siswa-task-arrow">›</span>
                  </article>
                ))}
              </div>
            )}

            <Link href="/siswa/tugas" className="siswa-panel-button">
              Semua Tugas
            </Link>
          </section>

          {/* NILAI TERAKHIR */}
          <section className="siswa-panel siswa-grade-panel">
            <div className="siswa-panel-heading">
              <h2>Nilai Terakhir</h2>
            </div>

            {data.nilai.length === 0 ? (
              <div className="siswa-empty">
                Belum ada nilai yang tersedia.
              </div>
            ) : (
              <div className="siswa-grade-list">
                {data.nilai.slice(0, 3).map((item, index) => (
                  <div className="siswa-grade-item" key={item.id}>
                    <div>
                      <strong>{item.mapel}</strong>
                      <small>{formatTanggal(item.tanggal)}</small>
                    </div>

                    <b className={`grade-color-${index % 3}`}>
                      {formatNilai(item)}
                    </b>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/siswa/penilaian"
              className="siswa-panel-button"
            >
              Transkrip Nilai
            </Link>
          </section>

          {/* IDENTITAS SISWA DARI DATABASE */}
          <section className="siswa-profile-card">
            <div className="siswa-avatar">{inisial}</div>

            <div>
              <strong>{namaSiswa}</strong>
              <small>{data.siswa.email}</small>
              <small>Kelas: {data.siswa.kelas || "-"}</small>
            </div>
          </section>
        </div>
      </div>

      {/* STATISTIK BELAJAR */}
      <section className="siswa-panel siswa-statistics">
        <div className="siswa-panel-heading">
          <div>
            <h2>Statistik Belajar Mingguan</h2>
            <p>
              Jumlah catatan penilaian berdasarkan hari selama minggu ini.
            </p>
          </div>

          <span className="siswa-chart-period">Minggu ini</span>
        </div>

        {data.statistik.length === 0 ? (
          <div className="siswa-empty">
            Belum ada data statistik belajar.
          </div>
        ) : (
          <div className="siswa-chart">
            {data.statistik.map((item) => {
              const aktivitas = Number(item.aktivitas) || 0;

              const tinggi =
                aktivitas === 0
                  ? 2
                  : (aktivitas / maksimumAktivitas) * 100;

              return (
                <div className="siswa-chart-column" key={item.hari}>
                  <span className="siswa-chart-value">
                    {aktivitas > 0 ? aktivitas : ""}
                  </span>

                  <div className="siswa-chart-bar-area">
                    <div
                      className="siswa-chart-bar"
                      style={{ height: `${tinggi}%` }}
                    />
                  </div>

                  <small>{item.hari}</small>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
