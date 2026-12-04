
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "./mapel.css";

type Kelas = {
  _id: string;
  nama: string;
  tingkat?: string;
};

type Mapel = {
  _id: string;
  nama: string;
  kode: string;
  kategori: string;
  warna: string;
  kurikulumTerpenuhi: number;
  totalKurikulum: number;
  progres: number;
  jumlahSiswa: number;
  kelas: Kelas[];
};

type Stats = {
  totalJamMengajar: number;
  totalSiswa: number;
  rataRataProgres: number;
  tugasBelumDinilai: number;
};

export default function MataPelajaranPage() {
  const [mapel, setMapel] = useState<Mapel[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalJamMengajar: 0,
    totalSiswa: 0,
    rataRataProgres: 0,
    tugasBelumDinilai: 0,
  });

  const [namaGuru, setNamaGuru] = useState("Guru");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterKategori, setFilterKategori] = useState("Semua");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/guru/mapel", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengambil data mata pelajaran."
        );
      }

      setMapel(result.mapel || []);
      setStats(result.stats || {
        totalJamMengajar: 0,
        totalSiswa: 0,
        rataRataProgres: 0,
        tugasBelumDinilai: 0,
      });
      setNamaGuru(result.guru?.nama || "Guru");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredMapel = useMemo(() => {
    return mapel.filter((item) => {
      const cocokNama = item.nama
        .toLowerCase()
        .includes(search.toLowerCase());

      const cocokKategori =
        filterKategori === "Semua" ||
        item.kategori === filterKategori;

      return cocokNama && cocokKategori;
    });
  }, [mapel, search, filterKategori]);

  function getWarna(warna: string, index: number) {
    if (warna === "biru") return "blue";
    if (warna === "merah") return "red";
    if (warna === "hijau") return "green";

    return ["green", "blue", "red", "emerald"][index % 4];
  }

  return (
    <div className="mapel-app">
      <aside className="mapel-sidebar">
        <div className="mapel-brand">
          <h2>Luqman LMS</h2>
          <span>Portal Akademik</span>
        </div>

        <nav className="mapel-nav">
          <Link href="/guru/dashboard" className="mapel-nav-item">
            <span>▦</span> Dashboard
          </Link>

          <Link href="/guru/siswa" className="mapel-nav-item">
            <span>♙</span> Data Siswa
          </Link>

          <Link href="/guru/mapel" className="mapel-nav-item active">
            <span>▣</span> Mata Pelajaran
          </Link>

          <Link href="/guru/materi" className="mapel-nav-item">
            <span>▤</span> Materi
          </Link>

          <Link href="/guru/tugas" className="mapel-nav-item">
            <span>▧</span> Tugas
          </Link>

          <Link href="/guru/penilaian" className="mapel-nav-item">
            <span>☆</span> Penilaian
          </Link>

          <Link href="/guru/laporan" className="mapel-nav-item">
            <span>▣</span> Laporan
          </Link>

          <Link href="/guru/manajemen-user" className="mapel-nav-item">
            <span>♧</span> Manajemen User
          </Link>
        </nav>

        <div className="mapel-sidebar-bottom">
          <Link href="/guru/bantuan" className="mapel-nav-item">
            <span>ⓘ</span> Pusat Bantuan
          </Link>

          <button
            className="mapel-logout"
            onClick={() => {
              window.location.href = "/login";
            }}
          >
            <span>⇥</span> Logout
          </button>
        </div>
      </aside>

      <main className="mapel-main">
        <header className="mapel-header">
          <div className="mapel-header-title">Mata Pelajaran</div>

          <div className="mapel-header-actions">
            <div className="mapel-search">
              <span>⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari mata pelajaran..."
              />
            </div>

            <button className="mapel-icon-button" title="Notifikasi">
              ♧
            </button>

            <button className="mapel-icon-button" title="Pengaturan">
              ⚙
            </button>

            <div className="mapel-profile">
              <span className="mapel-avatar">
                {namaGuru.charAt(0).toUpperCase()}
              </span>
              <span>Pak {namaGuru}</span>
            </div>
          </div>
        </header>

        <section className="mapel-content">
          <div className="mapel-section-heading">
            <div>
              <span className="mapel-year">
                TAHUN AJARAN 2026/2027
              </span>
              <h1>Daftar Pengajaran Anda</h1>
            </div>

            <div className="mapel-heading-actions">
              <div className="mapel-filter-wrap">
                <button
                  className="mapel-filter-button"
                  onClick={() => setFilterOpen(!filterOpen)}
                >
                  ☰ Filter
                </button>

                {filterOpen && (
                  <div className="mapel-filter-menu">
                    {["Semua", "Wajib", "Pilihan"].map((kategori) => (
                      <button
                        key={kategori}
                        className={
                          filterKategori === kategori ? "selected" : ""
                        }
                        onClick={() => {
                          setFilterKategori(kategori);
                          setFilterOpen(false);
                        }}
                      >
                        {kategori}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {loading && (
            <div className="mapel-message">
              Memuat data mata pelajaran...
            </div>
          )}

          {!loading && error && (
            <div className="mapel-error">
              <p>{error}</p>
              <button onClick={loadData}>Coba Lagi</button>
            </div>
          )}

          {!loading && !error && (
            <>
              <div className="mapel-grid">
                {filteredMapel.map((item, index) => (
                  <article
                    className={`mapel-card ${getWarna(item.warna, index)}`}
                    key={item._id}
                  >
                    <div className="mapel-card-pattern" />

                    <div className="mapel-card-top">
                      <span className="mapel-category">
                        {item.kategori}
                      </span>
                      <span className="mapel-card-symbol">♧</span>
                    </div>

                    <h2>{item.nama}</h2>

                    {item.kode && (
                      <span className="mapel-code">{item.kode}</span>
                    )}

                    <div className="mapel-card-info">
                      <span>
                        ◉{" "}
                        {item.kelas.length > 0
                          ? item.kelas.map((kelas) => kelas.nama).join(", ")
                          : "Belum ada kelas"}
                      </span>

                      <span className="mapel-student-count">
                        ♙ {item.jumlahSiswa} Siswa
                      </span>
                    </div>

                    <div className="mapel-progress-area">
                      <div className="mapel-progress-label">
                        <span>Kurikulum Terpenuhi</span>
                        <strong>{item.progres}%</strong>
                      </div>

                      <div className="mapel-progress-track">
                        <div
                          className="mapel-progress-fill"
                          style={{ width: `${item.progres}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/guru/kurikulum?mapelId=${item._id}`}
                      className="mapel-card-link"
                    >
                      Lihat Kurikulum <span>→</span>
                    </Link>
                  </article>
                ))}
              </div>

              {filteredMapel.length === 0 && (
                <div className="mapel-empty">
                  {mapel.length === 0
                    ? "Belum ada mata pelajaran yang ditugaskan kepada Anda oleh admin."
                    : "Tidak ada mata pelajaran yang sesuai dengan pencarian."}
                </div>
              )}

              <div className="mapel-stats">
                <div className="mapel-stat-card">
                  <span>Total Jam Mengajar</span>
                  <strong className="green-text">
                    {stats.totalJamMengajar}
                  </strong>
                  <small>Jam/Minggu</small>
                </div>

                <div className="mapel-stat-card">
                  <span>Total Siswa Dibimbing</span>
                  <strong className="blue-text">
                    {stats.totalSiswa}
                  </strong>
                  <small>Siswa</small>
                </div>

                <div className="mapel-stat-card">
                  <span>Rata-rata Progres</span>
                  <strong className="orange-text">
                    {stats.rataRataProgres}%
                  </strong>
                  <small>Kurikulum</small>
                </div>

                <div className="mapel-stat-card">
                  <span>Tugas Belum Dinilai</span>
                  <strong className="red-text">
                    {stats.tugasBelumDinilai}
                  </strong>
                  <small>Berkas</small>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
