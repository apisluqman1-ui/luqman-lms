
"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import "./tugas.css";

type Pilihan = {
  _id: string;
  nama: string;
};

type TugasItem = {
  _id: string;
  judul: string;
  deskripsi: string;
  mapel: string;
  mapelId: string;
  kelas: string;
  kelasId: string;
  tanggalDeadline: string;
  status: string;
  totalSiswa: number;
  terkumpul: number;
  progress: number;
  terlambat: boolean;
};

type Aktivitas = {
  _id: string;
  namaSiswa: string;
  judulTugas: string;
  mapel: string;
  namaFile: string;
  ukuranFile: string;
  status: string;
  tanggal: string;
};

type Stats = {
  tugasAktif: number;
  menungguPenilaian: number;
  deadlineDekat: number;
  tugasSelesai: number;
  jumlahPengumpulan: number;
  jumlahSiswa: number;
};

const defaultStats: Stats = {
  tugasAktif: 0,
  menungguPenilaian: 0,
  deadlineDekat: 0,
  tugasSelesai: 0,
  jumlahPengumpulan: 0,
  jumlahSiswa: 0,
};

// Membaca respons API dengan aman
async function readApiResponse(response: Response) {
  const text = await response.text();

  if (!text.trim()) {
    throw new Error(
      `Server memberikan respons kosong. Status: ${response.status}.`
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Respons API bukan JSON. Status: ${response.status}. Periksa route.ts.`
    );
  }
}

export default function GuruTugasPage() {
  const [tugas, setTugas] = useState<TugasItem[]>([]);
  const [kelas, setKelas] = useState<Pilihan[]>([]);
  const [mapel, setMapel] = useState<Pilihan[]>([]);
  const [aktivitas, setAktivitas] = useState<Aktivitas[]>([]);
  const [tenggat, setTenggat] = useState<TugasItem[]>([]);
  const [stats, setStats] = useState<Stats>(defaultStats);
  const [namaGuru, setNamaGuru] = useState("Guru");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterMapel, setFilterMapel] = useState("semua");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [view, setView] = useState<"grid" | "list">("grid");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    judul: "",
    deskripsi: "",
    mapelId: "",
    kelasId: "",
    tanggalDeadline: "",
    lampiranUrl: "",
  });

  // ========================================
  // LOAD DATA TUGAS
  // ========================================
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/guru/tugas", {
        method: "GET",
        cache: "no-store",
      });

      const result = await readApiResponse(response);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ||
            `Gagal memuat data tugas. Status: ${response.status}.`
        );
      }

      setTugas(result.tugas || []);
      setKelas(result.kelas || []);
      setMapel(result.mapel || []);
      setAktivitas(result.aktivitas || []);
      setTenggat(result.tenggat || []);
      setStats(result.stats || defaultStats);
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

  // ========================================
  // FILTER TUGAS
  // ========================================
  const tugasDitampilkan = tugas.filter((item) => {
    const cocokSearch =
      (item.judul || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.mapel || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.kelas || "").toLowerCase().includes(search.toLowerCase());

    const cocokMapel =
      filterMapel === "semua" || item.mapelId === filterMapel;

    const cocokStatus =
      filterStatus === "semua" ||
      (filterStatus === "aktif" && item.status === "Aktif") ||
      (filterStatus === "selesai" && item.status === "Selesai");

    return cocokSearch && cocokMapel && cocokStatus;
  });

  // ========================================
  // FORMAT TANGGAL
  // ========================================
  function formatTanggal(value: string) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatWaktu(value: string) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function sisaWaktu(value: string) {
    if (!value) return "-";

    const selisih = new Date(value).getTime() - Date.now();

    if (Number.isNaN(selisih)) return "-";
    if (selisih <= 0) return "Deadline terlewat";

    const hari = Math.floor(
      selisih / (1000 * 60 * 60 * 24)
    );

    const jam = Math.floor(
      (selisih % (1000 * 60 * 60 * 24)) /
        (1000 * 60 * 60)
    );

    if (hari > 0) return `${hari} hari lagi`;

    return `${jam} jam lagi`;
  }

  // ========================================
  // TAMBAH TUGAS
  // ========================================
  async function handleTambah(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      !form.judul.trim() ||
      !form.mapelId ||
      !form.kelasId ||
      !form.tanggalDeadline
    ) {
      alert("Lengkapi judul, mapel, kelas, dan deadline.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/guru/tugas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await readApiResponse(response);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Gagal membuat tugas."
        );
      }

      setModalOpen(false);

      setForm({
        judul: "",
        deskripsi: "",
        mapelId: "",
        kelasId: "",
        tanggalDeadline: "",
        lampiranUrl: "",
      });

      await loadData();

      alert("Tugas berhasil dibuat.");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // HAPUS TUGAS
  // ========================================
  async function handleHapus(id: string) {
    const yakin = window.confirm(
      "Yakin ingin menghapus tugas ini?"
    );

    if (!yakin) return;

    try {
      const response = await fetch(
        `/api/guru/tugas/${id}`,
        {
          method: "DELETE",
        }
      );

      const result = await readApiResponse(response);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Gagal menghapus tugas."
        );
      }

      await loadData();

      alert("Tugas berhasil dihapus.");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    }
  }

  // ========================================
  // TAMPILAN HALAMAN
  // ========================================
  return (
    <div className="tugas-app">
      <aside className="tugas-sidebar">
        <div className="tugas-brand">
          <div className="tugas-brand-icon">✦</div>
          <div>
            <strong>Luqman LMS</strong>
            <small>Portal Akademik</small>
          </div>
        </div>

        <nav className="tugas-navigation">
          <Link href="/guru/dashboard" className="tugas-nav-link">
            <span>▦</span> Dashboard
          </Link>

          <Link href="/guru/siswa" className="tugas-nav-link">
            <span>♙</span> Data Siswa
          </Link>

          <Link href="/guru/mapel" className="tugas-nav-link">
            <span>▣</span> Mata Pelajaran
          </Link>

          <Link href="/guru/materi" className="tugas-nav-link">
            <span>▤</span> Materi
          </Link>

          <Link
            href="/guru/tugas"
            className="tugas-nav-link active"
          >
            <span>▧</span> Tugas
          </Link>

          <Link href="/guru/penilaian" className="tugas-nav-link">
            <span>☆</span> Penilaian
          </Link>

          <Link href="/guru/laporan" className="tugas-nav-link">
            <span>▣</span> Laporan
          </Link>

          <Link
            href="/guru/manajemen-user"
            className="tugas-nav-link"
          >
            <span>♧</span> Manajemen User
          </Link>
        </nav>

        <div className="tugas-sidebar-bottom">
          <Link href="/guru/bantuan" className="tugas-nav-link">
            <span>ⓘ</span> Pusat Bantuan
          </Link>

          <button
            className="tugas-logout"
            onClick={() => {
              window.location.href = "/login";
            }}
          >
            <span>⇥</span> Logout
          </button>
        </div>
      </aside>

      <main className="tugas-main">
        <header className="tugas-header">
          <div className="tugas-header-brand">
            Luqman LMS
          </div>

          <div className="tugas-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Cari tugas..."
            />
          </div>

          <div className="tugas-header-right">
            <button title="Notifikasi">♧</button>
            <button title="Pengaturan">⚙</button>

            <div className="tugas-profile">
              <span>
                {namaGuru.charAt(0).toUpperCase()}
              </span>
              <small>Profile</small>
            </div>
          </div>
        </header>

        <section className="tugas-content">
          <div className="tugas-title-row">
            <div>
              <h1>Manajemen Tugas</h1>
              <p>
                Kelola semua penugasan dan pantau progres
                pengumpulan siswa.
              </p>
            </div>

            <button
              className="tugas-create-button"
              onClick={() => setModalOpen(true)}
            >
              ＋ Create Assignment
            </button>
          </div>

          {/* STATISTIK */}
          <div className="tugas-stats">
            <div className="tugas-stat-card">
              <div className="tugas-stat-top">
                <span className="stat-icon green">▤</span>
                <small className="green-text">Aktif</small>
              </div>
              <p>Tugas Aktif</p>
              <strong>{stats.tugasAktif}</strong>
            </div>

            <div className="tugas-stat-card">
              <div className="tugas-stat-top">
                <span className="stat-icon blue">▣</span>
                <small>Perlu diperiksa</small>
              </div>
              <p>Menunggu Penilaian</p>
              <strong>{stats.menungguPenilaian}</strong>
            </div>

            <div className="tugas-stat-card">
              <div className="tugas-stat-top">
                <span className="stat-icon red">!</span>
                <small className="red-text">Perhatian</small>
              </div>
              <p>Deadline Hari Ini / Dekat</p>
              <strong>{stats.deadlineDekat}</strong>
            </div>

            <div className="tugas-stat-card">
              <div className="tugas-stat-top">
                <span className="stat-icon purple">◉</span>
                <small className="green-text">Selesai</small>
              </div>
              <p>Tugas Selesai</p>
              <strong>{stats.tugasSelesai}</strong>
            </div>
          </div>

          {/* FILTER */}
          <div className="tugas-filter-row">
            <select
              value={filterMapel}
              onChange={(event) =>
                setFilterMapel(event.target.value)
              }
            >
              <option value="semua">
                Filter: Mata Pelajaran
              </option>

              {mapel.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.nama}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(event) =>
                setFilterStatus(event.target.value)
              }
            >
              <option value="semua">Status: Semua</option>
              <option value="aktif">Aktif</option>
              <option value="selesai">Selesai</option>
            </select>

            <div className="tugas-view-switch">
              <button
                className={view === "grid" ? "selected" : ""}
                onClick={() => setView("grid")}
                title="Tampilan kartu"
              >
                ▦
              </button>

              <button
                className={view === "list" ? "selected" : ""}
                onClick={() => setView("list")}
                title="Tampilan daftar"
              >
                ☷
              </button>
            </div>
          </div>

          {/* DAFTAR TUGAS */}
          {loading ? (
            <div className="tugas-message">
              Memuat data tugas...
            </div>
          ) : error ? (
            <div className="tugas-message tugas-error">
              {error}
              <button onClick={loadData}>
                Coba lagi
              </button>
            </div>
          ) : (
            <>
              <div
                className={`tugas-card-grid ${
                  view === "list" ? "list-view" : ""
                }`}
              >
                {tugasDitampilkan.map((item, index) => (
                  <article
                    className="tugas-card"
                    key={item._id}
                  >
                    <div
                      className={`tugas-card-symbol symbol-${
                        index % 4
                      }`}
                    >
                      {index % 4 === 0
                        ? "Σ"
                        : index % 4 === 1
                        ? "▣"
                        : index % 4 === 2
                        ? "⌛"
                        : "▤"}
                    </div>

                    <div className="tugas-card-status">
                      {item.status === "Selesai"
                        ? "Completed"
                        : "Aktif"}
                    </div>

                    <h2>{item.judul}</h2>

                    <p className="tugas-card-subtitle">
                      {item.mapel} • {item.kelas}
                    </p>

                    <p className="tugas-card-description">
                      {item.deskripsi ||
                        "Belum ada deskripsi tugas."}
                    </p>

                    <div className="tugas-progress-heading">
                      <span>Submission Progress</span>
                      <strong>
                        {item.terkumpul}/{item.totalSiswa} (
                        {item.progress}%)
                      </strong>
                    </div>

                    <div className="tugas-progress-track">
                      <div
                        className="tugas-progress-fill"
                        style={{
                          width: `${item.progress}%`,
                        }}
                      />
                    </div>

                    <div className="tugas-card-footer">
                      <span
                        className={
                          item.terlambat ? "deadline-red" : ""
                        }
                      >
                        ◷ {formatTanggal(item.tanggalDeadline)}
                      </span>

                      <span>
                        {sisaWaktu(item.tanggalDeadline)}
                      </span>
                    </div>

                    <div className="tugas-card-actions">
                      <button
                        onClick={() => handleHapus(item._id)}
                      >
                        Hapus
                      </button>
                    </div>
                  </article>
                ))}

                <button
                  className="tugas-new-card"
                  onClick={() => setModalOpen(true)}
                >
                  <span>＋</span>
                  <strong>Buat Tugas Baru</strong>
                  <small>
                    Tambahkan instruksi, lampiran, dan atur
                    tenggat waktu untuk siswa.
                  </small>
                </button>
              </div>

              {tugasDitampilkan.length === 0 && (
                <div className="tugas-empty">
                  Belum ada tugas yang sesuai dengan filter.
                </div>
              )}
            </>
          )}

          {/* AKTIVITAS DAN DEADLINE */}
          <div className="tugas-bottom-grid">
            <section className="tugas-activity-panel">
              <div className="tugas-panel-heading">
                <h2>Aktivitas Pengumpulan Terbaru</h2>
                <Link href="/guru/penilaian">
                  Lihat Semua
                </Link>
              </div>

              {aktivitas.length === 0 ? (
                <p className="tugas-empty-small">
                  Belum ada siswa yang mengumpulkan tugas.
                </p>
              ) : (
                aktivitas.map((item) => (
                  <div
                    className="tugas-activity-item"
                    key={item._id}
                  >
                    <div className="tugas-avatar">
                      {item.namaSiswa
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="tugas-activity-info">
                      <strong>{item.namaSiswa}</strong>
                      <p>
                        mengumpulkan{" "}
                        <b>{item.judulTugas}</b>
                      </p>
                      <small>{formatWaktu(item.tanggal)}</small>
                    </div>

                    <span className="tugas-file-label">
                      {item.ukuranFile ||
                        item.namaFile ||
                        item.status}
                    </span>

                    <span className="tugas-activity-arrow">
                      ›
                    </span>
                  </div>
                ))
              )}
            </section>

            <section className="tugas-deadline-panel">
              <div className="tugas-panel-heading">
                <h2>▣ Tenggat Mendatang</h2>
              </div>

              {tenggat.length === 0 ? (
                <p className="tugas-empty-small">
                  Tidak ada tenggat mendatang.
                </p>
              ) : (
                <div className="tugas-deadline-list">
                  {tenggat.map((item) => (
                    <div
                      className="tugas-deadline-item"
                      key={item._id}
                    >
                      <span className="deadline-dot" />

                      <div>
                        <small>
                          {formatTanggal(item.tanggalDeadline)}
                        </small>

                        <strong>{item.judul}</strong>

                        <p>
                          {item.terkumpul}/{item.totalSiswa}{" "}
                          siswa mengumpulkan
                        </p>

                        <em>
                          {sisaWaktu(item.tanggalDeadline)}
                        </em>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Link
                href="/guru/kalender"
                className="tugas-calendar-button"
              >
                Buka Kalender Akademik
              </Link>
            </section>
          </div>
        </section>
      </main>

      {/* MODAL TAMBAH TUGAS */}
      {modalOpen && (
        <div
          className="tugas-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form
            className="tugas-modal"
            onSubmit={handleTambah}
          >
            <div className="tugas-modal-heading">
              <div>
                <h2>Create Assignment</h2>
                <p>Buat tugas untuk kelas yang kamu ajar.</p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <label>
              Judul Tugas
              <input
                required
                value={form.judul}
                onChange={(event) =>
                  setForm({
                    ...form,
                    judul: event.target.value,
                  })
                }
                placeholder="Masukkan judul tugas"
              />
            </label>

            <label>
              Deskripsi / Instruksi
              <textarea
                rows={4}
                value={form.deskripsi}
                onChange={(event) =>
                  setForm({
                    ...form,
                    deskripsi: event.target.value,
                  })
                }
                placeholder="Tuliskan instruksi pengerjaan..."
              />
            </label>

            <div className="tugas-form-row">
              <label>
                Mata Pelajaran
                <select
                  required
                  value={form.mapelId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      mapelId: event.target.value,
                    })
                  }
                >
                  <option value="">Pilih mapel</option>

                  {mapel.map((item) => (
                    <option
                      key={item._id}
                      value={item._id}
                    >
                      {item.nama}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Kelas
                <select
                  required
                  value={form.kelasId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      kelasId: event.target.value,
                    })
                  }
                >
                  <option value="">Pilih kelas</option>

                  {kelas.map((item) => (
                    <option
                      key={item._id}
                      value={item._id}
                    >
                      {item.nama}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Deadline
              <input
                type="datetime-local"
                required
                value={form.tanggalDeadline}
                onChange={(event) =>
                  setForm({
                    ...form,
                    tanggalDeadline: event.target.value,
                  })
                }
              />
            </label>

            <label>
              URL Lampiran (opsional)
              <input
                type="url"
                value={form.lampiranUrl}
                onChange={(event) =>
                  setForm({
                    ...form,
                    lampiranUrl: event.target.value,
                  })
                }
                placeholder="https://..."
              />
            </label>

            {kelas.length === 0 || mapel.length === 0 ? (
              <p className="tugas-form-warning">
                Admin belum memberikan penugasan kelas atau
                mata pelajaran kepada akun guru ini.
              </p>
            ) : null}

            <div className="tugas-modal-actions">
              <button
                type="button"
                className="tugas-modal-cancel"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="tugas-modal-save"
                disabled={
                  saving ||
                  kelas.length === 0 ||
                  mapel.length === 0
                }
              >
                {saving
                  ? "Menyimpan..."
                  : "Create Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
