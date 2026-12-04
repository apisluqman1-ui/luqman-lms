
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "./materi.css";

type Mapel = {
  _id: string;
  nama: string;
  kode: string;
};

type Materi = {
  _id: string;
  judul: string;
  topik: string;
  tipe: string;
  ukuran: string;
  fileUrl: string;
  tanggal: string;
  mapel: Mapel | null;
};

type Stats = {
  totalMateri: number;
  jumlahPDF: number;
  jumlahVideo: number;
  jumlahModul: number;
  totalPenyimpanan: string;
};

const initialStats: Stats = {
  totalMateri: 0,
  jumlahPDF: 0,
  jumlahVideo: 0,
  jumlahModul: 0,
  totalPenyimpanan: "0 MB",
};

export default function MateriPage() {
  const [materi, setMateri] = useState<Materi[]>([]);
  const [mapel, setMapel] = useState<Mapel[]>([]);
  const [stats, setStats] = useState<Stats>(initialStats);
  const [namaGuru, setNamaGuru] = useState("Guru");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterMapel, setFilterMapel] = useState("semua");
  const [activeMapel, setActiveMapel] = useState("semua");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [view, setView] = useState<"table" | "grid">("table");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    judul: "",
    topik: "",
    mapelId: "",
    tipe: "PDF",
    ukuran: "",
    fileUrl: "",
  });

  async function loadData(targetPage = page) {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(targetPage),
        search,
        mapel: filterMapel,
      });

      const response = await fetch(
        `/api/guru/materi?${params.toString()}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil materi.");
      }

      setMateri(result.materi || []);
      setMapel(result.mapel || []);
      setStats(result.stats || initialStats);
      setNamaGuru(result.guru?.nama || "Guru");
      setTotalPages(result.pagination?.totalPages || 1);
      setTotalData(result.pagination?.total || 0);
      setPage(targetPage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(1);
    // Pemuatan awal halaman.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(1);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filterMapel]);

  const filteredMateri = useMemo(() => {
    if (activeMapel === "semua") return materi;

    return materi.filter(
      (item) => item.mapel?._id === activeMapel
    );
  }, [materi, activeMapel]);

  function formatTanggal(tanggal: string) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function getTipeClass(tipe: string) {
    switch (tipe) {
      case "PDF":
        return "pdf";
      case "Video":
        return "video";
      case "Modul Interaktif":
        return "modul";
      default:
        return "dokumen";
    }
  }

  function getTipeIcon(tipe: string) {
    switch (tipe) {
      case "PDF":
        return "▣";
      case "Video":
        return "▣";
      case "Modul Interaktif":
        return "▤";
      default:
        return "▤";
    }
  }

  async function handleTambahMateri(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.judul.trim() || !form.mapelId) {
      alert("Judul dan mata pelajaran wajib diisi.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/guru/materi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan materi.");
      }

      setModalOpen(false);
      setForm({
        judul: "",
        topik: "",
        mapelId: "",
        tipe: "PDF",
        ukuran: "",
        fileUrl: "",
      });

      await loadData(1);
      alert("Materi berhasil ditambahkan.");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="materi-app">
      <aside className="materi-sidebar">
        <div className="materi-brand">
          <div className="materi-brand-icon">✦</div>
          <div>
            <h2>Luqman LMS</h2>
            <span>Portal Akademik</span>
          </div>
        </div>

        <nav className="materi-nav">
          <Link href="/guru/dashboard" className="materi-nav-item">
            <span>▦</span> Dashboard
          </Link>
          <Link href="/guru/siswa" className="materi-nav-item">
            <span>♙</span> Data Siswa
          </Link>
          <Link href="/guru/mapel" className="materi-nav-item">
            <span>▣</span> Mata Pelajaran
          </Link>
          <Link href="/guru/materi" className="materi-nav-item active">
            <span>▤</span> Materi
          </Link>
          <Link href="/guru/tugas" className="materi-nav-item">
            <span>▧</span> Tugas
          </Link>
          <Link href="/guru/penilaian" className="materi-nav-item">
            <span>☆</span> Penilaian
          </Link>
          <Link href="/guru/laporan" className="materi-nav-item">
            <span>▣</span> Laporan
          </Link>
          <Link href="/guru/manajemen-user" className="materi-nav-item">
            <span>♧</span> Manajemen User
          </Link>
        </nav>

        <div className="materi-sidebar-bottom">
          <Link href="/guru/bantuan" className="materi-nav-item">
            <span>ⓘ</span> Pusat Bantuan
          </Link>
          <button
            className="materi-logout"
            onClick={() => {
              window.location.href = "/login";
            }}
          >
            <span>⇥</span> Logout
          </button>
        </div>
      </aside>

      <main className="materi-main">
        <header className="materi-header">
          <div className="materi-header-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari materi atau topik..."
            />
          </div>

          <div className="materi-header-right">
            <button className="materi-header-icon" title="Notifikasi">
              ♧
            </button>
            <button className="materi-header-icon" title="Pengaturan">
              ⚙
            </button>
            <div className="materi-user">
              <div>
                <strong>Prof. {namaGuru}</strong>
                <small>Guru</small>
              </div>
              <span>{namaGuru.charAt(0).toUpperCase()}</span>
            </div>
          </div>
        </header>

        <section className="materi-content">
          <div className="materi-title-row">
            <div>
              <h1>Manajemen Materi</h1>
              <p>
                Kelola dokumen, video, dan aset pembelajaran di seluruh
                kurikulum.
              </p>
            </div>

            <button
              className="materi-add-button"
              onClick={() => setModalOpen(true)}
            >
              <span>＋</span> Tambah Materi Baru
            </button>
          </div>

          <div className="materi-stat-grid">
            <div className="materi-stat-card">
              <span className="materi-stat-icon green">▣</span>
              <strong>{stats.jumlahPDF}</strong>
              <small>Dokumen PDF</small>
            </div>

            <div className="materi-stat-card">
              <span className="materi-stat-icon blue">▣</span>
              <strong>{stats.jumlahVideo}</strong>
              <small>Video Pembelajaran</small>
            </div>

            <div className="materi-stat-card">
              <span className="materi-stat-icon red">▤</span>
              <strong>{stats.jumlahModul}</strong>
              <small>Modul Interaktif</small>
            </div>

            <div className="materi-stat-card">
              <span className="materi-stat-icon teal">☁</span>
              <strong>{stats.totalPenyimpanan}</strong>
              <small>Total Penyimpanan</small>
            </div>
          </div>

          <section className="materi-table-panel">
            <div className="materi-table-toolbar">
              <div className="materi-tabs">
                <button
                  className={activeMapel === "semua" ? "active" : ""}
                  onClick={() => setActiveMapel("semua")}
                >
                  Semua Subjek
                </button>

                {mapel.map((item) => (
                  <button
                    key={item._id}
                    className={activeMapel === item._id ? "active" : ""}
                    onClick={() => setActiveMapel(item._id)}
                  >
                    {item.nama}
                  </button>
                ))}
              </div>

              <div className="materi-view-actions">
                <button
                  className={view === "grid" ? "active" : ""}
                  onClick={() => setView("grid")}
                  title="Tampilan kartu"
                >
                  ▦
                </button>
                <button
                  className={view === "table" ? "active" : ""}
                  onClick={() => setView("table")}
                  title="Tampilan tabel"
                >
                  ☷
                </button>
              </div>
            </div>

            {loading ? (
              <div className="materi-state">Memuat data materi...</div>
            ) : error ? (
              <div className="materi-state materi-error">
                <p>{error}</p>
                <button onClick={() => loadData(1)}>Coba Lagi</button>
              </div>
            ) : filteredMateri.length === 0 ? (
              <div className="materi-state">
                Belum ada materi untuk ditampilkan.
              </div>
            ) : view === "table" ? (
              <div className="materi-table-scroll">
                <table className="materi-table">
                  <thead>
                    <tr>
                      <th>NAMA MATERI</th>
                      <th>SUBJEK / TOPIK</th>
                      <th>TIPE</th>
                      <th>UKURAN</th>
                      <th>TANGGAL UPLOAD</th>
                      <th>AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMateri.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="materi-name-cell">
                            <span className={`materi-file-icon ${getTipeClass(item.tipe)}`}>
                              {getTipeIcon(item.tipe)}
                            </span>
                            <div>
                              <strong>{item.judul}</strong>
                              <small>{item.topik || "Materi pembelajaran"}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{item.mapel?.nama || "Tanpa mapel"}</strong>
                          <small className="materi-secondary">
                            {item.topik || "-"}
                          </small>
                        </td>
                        <td>
                          <span className={`materi-type ${getTipeClass(item.tipe)}`}>
                            {item.tipe}
                          </span>
                        </td>
                        <td>{item.ukuran}</td>
                        <td>{formatTanggal(item.tanggal)}</td>
                        <td>
                          {item.fileUrl ? (
                            <a
                              href={item.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="materi-action-link"
                            >
                              Lihat
                            </a>
                          ) : (
                            <span className="materi-no-file">Belum ada file</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="materi-card-grid">
                {filteredMateri.map((item) => (
                  <article className="materi-document-card" key={item._id}>
                    <span className={`materi-file-icon ${getTipeClass(item.tipe)}`}>
                      {getTipeIcon(item.tipe)}
                    </span>
                    <span className={`materi-type ${getTipeClass(item.tipe)}`}>
                      {item.tipe}
                    </span>
                    <h3>{item.judul}</h3>
                    <p>{item.mapel?.nama || "Tanpa mata pelajaran"}</p>
                    <small>{item.topik || "Materi pembelajaran"}</small>
                    <div className="materi-document-footer">
                      <span>{item.ukuran}</span>
                      {item.fileUrl && (
                        <a href={item.fileUrl} target="_blank" rel="noreferrer">
                          Buka →
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="materi-table-footer">
              <span>
                Menampilkan {totalData === 0 ? 0 : (page - 1) * 5 + 1}
                {" - "}
                {Math.min(page * 5, totalData)} dari {totalData} materi
              </span>

              <div>
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => loadData(page - 1)}
                >
                  Sebelumnya
                </button>
                <button
                  disabled={page >= totalPages || loading}
                  onClick={() => loadData(page + 1)}
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </section>
        </section>
      </main>

      {modalOpen && (
        <div
          className="materi-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form
            className="materi-modal"
            onSubmit={handleTambahMateri}
          >
            <div className="materi-modal-heading">
              <div>
                <h2>Tambah Materi Baru</h2>
                <p>Masukkan materi ke mata pelajaran yang kamu ajar.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <label>
              Nama Materi
              <input
                required
                value={form.judul}
                onChange={(event) =>
                  setForm({ ...form, judul: event.target.value })
                }
                placeholder="Contoh: Kalkulus Dasar - Pertemuan 1"
              />
            </label>

            <label>
              Mata Pelajaran
              <select
                required
                value={form.mapelId}
                onChange={(event) =>
                  setForm({ ...form, mapelId: event.target.value })
                }
              >
                <option value="">Pilih mata pelajaran</option>
                {mapel.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.nama}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subjek / Topik
              <input
                value={form.topik}
                onChange={(event) =>
                  setForm({ ...form, topik: event.target.value })
                }
                placeholder="Contoh: Turunan dan Integral"
              />
            </label>

            <div className="materi-form-row">
              <label>
                Tipe Materi
                <select
                  value={form.tipe}
                  onChange={(event) =>
                    setForm({ ...form, tipe: event.target.value })
                  }
                >
                  <option>PDF</option>
                  <option>Video</option>
                  <option>Dokumen</option>
                  <option>Modul Interaktif</option>
                </select>
              </label>

              <label>
                Ukuran
                <input
                  value={form.ukuran}
                  onChange={(event) =>
                    setForm({ ...form, ukuran: event.target.value })
                  }
                  placeholder="Contoh: 2.4 MB"
                />
              </label>
            </div>

            <label>
              URL File / Materi
              <input
                type="url"
                value={form.fileUrl}
                onChange={(event) =>
                  setForm({ ...form, fileUrl: event.target.value })
                }
                placeholder="https://..."
              />
            </label>

            <p className="materi-form-note">
              Form ini menyimpan data dan URL materi ke MongoDB.
              File fisik perlu diunggah ke penyimpanan terlebih dahulu.
            </p>

            <div className="materi-modal-actions">
              <button
                type="button"
                className="materi-cancel-button"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                className="materi-save-button"
                disabled={saving || mapel.length === 0}
              >
                {saving ? "Menyimpan..." : "Simpan Materi"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
