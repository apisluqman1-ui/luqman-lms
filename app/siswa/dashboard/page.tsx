
"use client";

import { useEffect, useState } from "react";

type Siswa = {
  id: string;
  nama: string;
  email: string;
  kelas: string;
  jurusan: string;
};

type DashboardData = {
  success: boolean;
  siswa: Siswa | null;
  totalSiswaAktif: number;
  mataPelajaran: unknown[];
  tugas: unknown[];
  materi: unknown[];
  nilai: unknown[];
  statistikMingguan: unknown[];
  pesan?: string;
};

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="sd-empty-state">
      <span>{icon}</span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export default function SiswaDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch("/api/siswa/dashboard", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Gagal memuat dashboard.");
        }

        setData(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <main className="sd-page">
        <div className="sd-message">Memuat dashboard siswa...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="sd-page">
        <div className="sd-message">
          <h2>Dashboard gagal dimuat</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  const nama = data?.siswa?.nama || "Siswa";

  return (
    <main className="sd-page">
      <header className="sd-topbar">
        <div className="sd-heading">
          <span className="sd-heading-icon">▣</span>
          <div>
            <strong>Dashboard Siswa - Luqman LMS</strong>
            <small>Portal Akademik</small>
          </div>
        </div>

        <div className="sd-top-right">
          <button title="Notifikasi">♧</button>
          <button title="Pengaturan">⚙</button>

          <div className="sd-user">
            <div>
              <strong>{nama}</strong>
              <small>
                Siswa • {data?.siswa?.kelas || "Kelas belum ditentukan"}
              </small>
            </div>
            <span className="sd-avatar">
              {nama.charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
      </header>

      <section className="sd-welcome">
        <div>
          <h1>Selamat pagi, {nama}! 👋</h1>
          <p>
            Selamat datang kembali di Luqman LMS. Semangat belajar
            dan raih prestasi terbaikmu!
          </p>
          <small>{data?.siswa?.jurusan || "Jurusan belum ditentukan"}</small>
        </div>
        <div className="sd-welcome-decoration">✦</div>
      </section>

      <section className="sd-main-grid">
        <div className="sd-left-column">
          <article className="sd-panel sd-subjects">
            <div className="sd-panel-title">
              <h2>Mata Pelajaran Aktif</h2>
              <span>Lihat Semua →</span>
            </div>

            <EmptyState
              icon="Σ"
              title="Belum ada mata pelajaran"
              description="Mata pelajaran akan muncul setelah datanya tersedia di database."
            />
          </article>

          <article className="sd-panel sd-materials">
            <div className="sd-panel-title">
              <h2>Materi Terbaru</h2>
              <span>Lihat Semua →</span>
            </div>

            <EmptyState
              icon="▤"
              title="Belum ada materi"
              description="Materi pembelajaran terbaru akan ditampilkan di sini."
            />
          </article>
        </div>

        <div className="sd-right-column">
          <article className="sd-panel sd-tasks">
            <div className="sd-panel-title">
              <h2>Tugas Mendatang</h2>
            </div>

            <EmptyState
              icon="▧"
              title="Belum ada tugas"
              description="Tugas dari guru akan muncul di sini."
            />

            <button className="sd-secondary-button">
              Semua Tugas →
            </button>
          </article>

          <article className="sd-panel sd-grades">
            <div className="sd-panel-title">
              <h2>Nilai Terakhir</h2>
            </div>

            <EmptyState
              icon="★"
              title="Belum ada nilai"
              description="Nilai tugas dan ujian akan tampil setelah guru melakukan penilaian."
            />

            <button className="sd-secondary-button">
              Transkrip Nilai →
            </button>
          </article>
        </div>
      </section>

      <section className="sd-panel sd-weekly">
        <div className="sd-panel-title">
          <div>
            <h2>Statistik Belajar Mingguan</h2>
            <p>Analisis durasi dan aktivitas belajar Anda</p>
          </div>
          <span className="sd-week-label">Mingguan</span>
        </div>

        <EmptyState
          icon="▥"
          title="Statistik belum tersedia"
          description="Grafik aktivitas belajar akan muncul setelah data aktivitas siswa tersimpan."
        />
      </section>

      <p className="sd-database-note">{data?.pesan}</p>

      <footer className="sd-footer">
        <span>
          © 2026 Luqman Learning Management System. All rights reserved.
        </span>
        <span>Digital Education • Smart Learning</span>
      </footer>
    </main>
  );
}
