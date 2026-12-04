"use client";

import { useEffect, useState } from "react";
import "./dashboard.css";

type Kelas = {
  nama: string;
  jumlahSiswa: number;
};

type Tugas = {
  id: string;
  judul: string;
  mataPelajaran: string;
  kelas: string;
  deadline: string;
  status: string;
  jumlahPengumpulan: number;
  totalSiswa: number;
};

type DashboardData = {
  statistik: {
    totalSiswa: number;
    totalKelas: number;
    tugasAktif: number;
    tugasSelesai: number;
  };
  kelas: Kelas[];
  tugasTerbaru: Tugas[];
};

export default function DashboardGuru() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function ambilData() {
      try {
        const response = await fetch("/api/guru/dashboard");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Gagal mengambil data");
        }

        setData(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan"
        );
      } finally {
        setLoading(false);
      }
    }

    ambilData();
  }, []);

  const formatTanggal = (tanggal: string) => {
    if (!tanggal) return "Belum ditentukan";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) return "Belum ditentukan";

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="guru-page">
      <aside className="guru-sidebar">
        <div className="guru-brand">
          <div className="guru-brand-icon">L</div>
          <div>
            <strong>Luqman LMS</strong>
            <span>Learning Management</span>
          </div>
        </div>

        <nav className="guru-menu">
          <a className="active" href="/guru/dashboard">
            <span>▦</span> Dashboard
          </a>
          <a href="/guru/siswa">
            <span>♙</span> Data Siswa
          </a>
          <a href="/guru/mata-pelajaran">
            <span>▣</span> Mata Pelajaran
          </a>
          <a href="/guru/materi">
            <span>▤</span> Materi
          </a>
          <a href="/guru/tugas">
            <span>▧</span> Tugas
          </a>
          <a href="/guru/penilaian">
            <span>☆</span> Penilaian
          </a>
          <a href="/guru/laporan">
            <span>▥</span> Laporan
          </a>
          <a href="/guru/manajemen-user">
            <span>♧</span> Manajemen User
          </a>
        </nav>

        <div className="guru-sidebar-bottom">
          <a href="/guru/bantuan">ⓘ Pusat Bantuan</a>
          <button
            onClick={() => {
              window.location.href = "/login";
            }}
          >
            ⇥ Logout
          </button>
        </div>
      </aside>

      <section className="guru-main">
        <header className="guru-topbar">
          <div className="guru-search">
            <span>⌕</span>
            <input placeholder="Cari materi atau siswa..." />
          </div>

          <div className="guru-profile">
            <button aria-label="Notifikasi">♧</button>
            <button aria-label="Pengaturan">⚙</button>
            <div className="guru-profile-info">
              <strong>Guru Pengajar</strong>
              <span>Luqman LMS</span>
            </div>
            <div className="guru-avatar">GB</div>
          </div>
        </header>

        <div className="guru-content">
          <div className="guru-heading">
            <div>
              <h1>Selamat Pagi, Guru!</h1>
              <p>
                Berikut adalah ringkasan kegiatan pembelajaran Anda hari ini.
              </p>
            </div>

            <div className="guru-heading-actions">
              <a href="/guru/jadwal" className="btn-outline">
                ▣ Jadwal Hari Ini
              </a>
              <a href="/guru/materi/tambah" className="btn-green">
                + Buat Materi Baru
              </a>
            </div>
          </div>

          {loading && <p className="guru-message">Memuat data dashboard...</p>}

          {error && <p className="guru-error">{error}</p>}

          {!loading && !error && data && (
            <>
              <div className="guru-stats">
                <div className="guru-stat-card">
                  <div className="stat-icon green">▣</div>
                  <span>Total Kelas</span>
                  <strong>{data.statistik.totalKelas}</strong>
                  <small>Kelas terdaftar</small>
                </div>

                <div className="guru-stat-card">
                  <div className="stat-icon blue">♙</div>
                  <span>Total Siswa</span>
                  <strong>{data.statistik.totalSiswa}</strong>
                  <small>Siswa terdaftar</small>
                </div>

                <div className="guru-stat-card">
                  <div className="stat-icon red">▤</div>
                  <span>Tugas Aktif</span>
                  <strong>{data.statistik.tugasAktif}</strong>
                  <small>Tugas berjalan</small>
                </div>

                <div className="guru-stat-card">
                  <div className="stat-icon dark">↗</div>
                  <span>Tugas Selesai</span>
                  <strong>{data.statistik.tugasSelesai}</strong>
                  <small>Tugas telah selesai</small>
                </div>
              </div>

              <div className="guru-middle">
                <section className="guru-panel kelas-panel">
                  <div className="guru-panel-header">
                    <h2>Kelas Berjalan</h2>
                    <a href="/guru/siswa">Lihat Semua</a>
                  </div>

                  <div className="kelas-list">
                    {data.kelas.length === 0 ? (
                      <p className="empty-data">Belum ada data kelas.</p>
                    ) : (
                      data.kelas.map((item) => (
                        <div className="kelas-card" key={item.nama}>
                          <div className="kelas-cover">
                            <span>LEARNING</span>
                            <strong>{item.nama}</strong>
                          </div>

                          <div className="kelas-info">
                            <strong>{item.nama}</strong>
                            <span>{item.jumlahSiswa} siswa</span>
                            <div className="kelas-progress">
                              <i />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="guru-panel tugas-panel">
                  <div className="guru-panel-header">
                    <h2>Tugas Terbaru</h2>
                  </div>

                  <div className="tugas-list">
                    {data.tugasTerbaru.length === 0 ? (
                      <p className="empty-data">Belum ada tugas.</p>
                    ) : (
                      data.tugasTerbaru.map((item) => (
                        <div className="tugas-item" key={item.id}>
                          <div className="tugas-avatar">T</div>
                          <div className="tugas-item-info">
                            <strong>{item.judul}</strong>
                            <span>{item.mataPelajaran || "Mata pelajaran"}</span>
                            <small>
                              Deadline: {formatTanggal(item.deadline)}
                            </small>
                          </div>
                          <span
                            className={`status-tag ${
                              item.status === "Selesai" ? "selesai" : "aktif"
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <a href="/guru/tugas" className="tugas-link">
                    Lihat Semua Tugas
                  </a>
                </section>
              </div>

              <section className="guru-panel performa-panel">
                <div className="guru-panel-header">
                  <div>
                    <h2>Ringkasan Aktivitas Tugas</h2>
                    <p>Jumlah pengumpulan pada tugas terbaru</p>
                  </div>
                  <span className="panel-label">Data MongoDB</span>
                </div>

                <div className="performa-list">
                  {data.tugasTerbaru.length === 0 ? (
                    <p className="empty-data">Belum ada aktivitas tugas.</p>
                  ) : (
                    data.tugasTerbaru.map((item) => {
                      const persen =
                        item.totalSiswa > 0
                          ? Math.min(
                              100,
                              (item.jumlahPengumpulan / item.totalSiswa) * 100
                            )
                          : 0;

                      return (
                        <div className="performa-item" key={item.id}>
                          <div className="performa-title">
                            <strong>{item.judul}</strong>
                            <span>
                              {item.jumlahPengumpulan}/{item.totalSiswa} siswa
                            </span>
                          </div>
                          <div className="performa-bar">
                            <i style={{ width: `${persen}%` }} />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </>
          )}

          <footer className="guru-footer">
            <span>© 2026 Luqman Learning Management System.</span>
            <span>Dashboard Guru · Sistem Informasi Akademik</span>
          </footer>
        </div>
      </section>
    </main>
  );
}