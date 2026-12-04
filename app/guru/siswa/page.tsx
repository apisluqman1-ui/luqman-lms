
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "./siswa.css";

interface Kelas {
  _id: string;
  nama: string;
  tingkat?: string;
}

interface Siswa {
  _id: string;
  name: string;
  email: string;
  kelasId?: Kelas | string | null;
  jenisKelamin?: string;
  status?: string;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  statistik?: {
    totalSiswa?: number;
    siswaAktif?: number;
    siswaNonaktif?: number;
  };
  kelas?: Kelas[];
  siswa?: Siswa[];
}

const PAGE_SIZE = 5;

export default function DataSiswaGuru() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [statistik, setStatistik] = useState({
    total: 0,
    aktif: 0,
    nonaktif: 0,
  });

  const [search, setSearch] = useState("");
  const [kelasFilter, setKelasFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (kelasFilter) params.set("kelas", kelasFilter);
      if (statusFilter) params.set("status", statusFilter);

      const response = await fetch(
        `/api/guru/siswa?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Gagal mengambil data (${response.status})`
        );
      }

      setSiswa(Array.isArray(data.siswa) ? data.siswa : []);
      setKelas(Array.isArray(data.kelas) ? data.kelas : []);

      setStatistik({
        total: data.statistik?.totalSiswa ?? 0,
        aktif: data.statistik?.siswaAktif ?? 0,
        nonaktif: data.statistik?.siswaNonaktif ?? 0,
      });

      setCurrentPage(1);
    } catch (err) {
      console.error("Data siswa:", err);
      setError(
        err instanceof Error ? err.message : "Gagal memuat data siswa."
      );
      setSiswa([]);
      setKelas([]);
      setStatistik({ total: 0, aktif: 0, nonaktif: 0 });
    } finally {
      setLoading(false);
    }
  }, [search, kelasFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadData]);

  const lakiLaki = useMemo(
    () =>
      siswa.filter((item) =>
        ["laki-laki", "laki laki", "l", "pria"].includes(
          (item.jenisKelamin || "").toLowerCase()
        )
      ).length,
    [siswa]
  );

  const perempuan = useMemo(
    () =>
      siswa.filter((item) =>
        ["perempuan", "p", "wanita"].includes(
          (item.jenisKelamin || "").toLowerCase()
        )
      ).length,
    [siswa]
  );

  const persentaseAktif =
    statistik.total > 0
      ? Math.round((statistik.aktif / statistik.total) * 1000) / 10
      : 0;

  const totalPages = Math.max(1, Math.ceil(siswa.length / PAGE_SIZE));
  const paginatedSiswa = siswa.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const getKelas = (kelasId?: Kelas | string | null) => {
    if (!kelasId) return "-";

    if (typeof kelasId === "string") {
      return kelas.find((item) => item._id === kelasId)?.nama || "-";
    }

    return kelasId.nama || "-";
  };

  const getInitial = (name: string) =>
    name?.trim().charAt(0).toUpperCase() || "S";

  const getGender = (gender?: string) => {
    const value = (gender || "").toLowerCase();

    if (["laki-laki", "laki laki", "l", "pria"].includes(value)) {
      return "Laki-laki";
    }

    if (["perempuan", "p", "wanita"].includes(value)) {
      return "Perempuan";
    }

    return "-";
  };

  const exportCSV = () => {
    if (!siswa.length) {
      alert("Tidak ada data siswa untuk diekspor.");
      return;
    }

    const rows = [
      ["ID", "Nama Lengkap", "Email", "Jenis Kelamin", "Kelas", "Status"],
      ...siswa.map((item) => [
        item._id,
        item.name,
        item.email,
        getGender(item.jenisKelamin),
        getKelas(item.kelasId),
        item.status || "-",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "data-siswa-guru.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const goToPage = (page: number) => {
    setCurrentPage(Math.min(Math.max(page, 1), totalPages));
  };

  return (
    <div className="siswa-page">
      <aside className="siswa-sidebar">
        <Link href="/guru/dashboard" className="siswa-brand">
          <div className="siswa-brand-logo">L</div>
          <div className="siswa-brand-text">
            <strong>Luqman LMS</strong>
            <span>Portal Akademik</span>
          </div>
        </Link>

        <div className="siswa-nav-list">
          <div className="siswa-nav-label">MENU UTAMA</div>

          <Link href="/guru/dashboard" className="siswa-nav-link">
            <span className="nav-icon">▦</span>
            Dashboard
          </Link>

          <Link href="/guru/siswa" className="siswa-nav-link active">
            <span className="nav-icon">♙</span>
            Data Siswa
          </Link>

          <Link href="/guru/mapel" className="siswa-nav-link">
            <span className="nav-icon">▣</span>
            Mata Pelajaran
          </Link>

          <Link href="/guru/materi" className="siswa-nav-link">
            <span className="nav-icon">▤</span>
            Materi
          </Link>

          <Link href="/guru/tugas" className="siswa-nav-link">
            <span className="nav-icon">▧</span>
            Tugas
          </Link>

          <Link href="/guru/penilaian" className="siswa-nav-link">
            <span className="nav-icon">☆</span>
            Penilaian
          </Link>

          <Link href="/guru/laporan" className="siswa-nav-link">
            <span className="nav-icon">▥</span>
            Laporan
          </Link>

          <Link href="/guru/users" className="siswa-nav-link">
            <span className="nav-icon">♧</span>
            Manajemen User
          </Link>
        </div>

        <div className="siswa-sidebar-bottom">
          <Link href="/guru/bantuan" className="siswa-nav-link">
            <span className="nav-icon">ⓘ</span>
            Pusat Bantuan
          </Link>
          <button
            className="siswa-logout"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            }}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="siswa-main">
        <header className="siswa-topbar">
          <div className="siswa-topbar-title">Data Siswa</div>
          <div className="siswa-topbar-right">
            <button type="button" aria-label="Notifikasi">♧</button>
            <button type="button" aria-label="Pengaturan">⚙</button>
            <div className="siswa-user">
              <div className="siswa-user-info">
                <strong>Guru</strong>
                <span>Pengajar</span>
              </div>
              <div className="siswa-user-avatar">G</div>
            </div>
          </div>
        </header>

        <div className="siswa-content">
          <div className="siswa-breadcrumb">
            <span>▣</span> Data Siswa <span>›</span> Luqman LMS
          </div>

          <section className="siswa-toolbar">
            <div className="siswa-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Cari berdasarkan nama atau NISN..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={kelasFilter}
              onChange={(event) => setKelasFilter(event.target.value)}
              aria-label="Filter kelas"
            >
              <option value="">Semua Kelas</option>
              {kelas.map((item) => (
                <option value={item._id} key={item._id}>
                  {item.nama}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status"
            >
              <option value="">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>

            <button
              type="button"
              className="siswa-export-button"
              onClick={exportCSV}
            >
              <span>⇩</span> Export CSV
            </button>
          </section>

          <div className="siswa-access-note">
            <span>ⓘ</span>
            Data yang ditampilkan hanya siswa dari kelas yang ditugaskan kepada Anda.
          </div>

          <section className="siswa-stat-grid">
            <article className="siswa-stat-card stat-total">
              <div className="stat-icon">♟</div>
              <div>
                <span>TOTAL SISWA</span>
                <strong>{statistik.total.toLocaleString("id-ID")}</strong>
              </div>
            </article>

            <article className="siswa-stat-card stat-male">
              <div className="stat-icon">♂</div>
              <div>
                <span>LAKI-LAKI</span>
                <strong>{lakiLaki.toLocaleString("id-ID")}</strong>
              </div>
            </article>

            <article className="siswa-stat-card stat-female">
              <div className="stat-icon">♀</div>
              <div>
                <span>PEREMPUAN</span>
                <strong>{perempuan.toLocaleString("id-ID")}</strong>
              </div>
            </article>

            <article className="siswa-stat-card stat-active">
              <div className="stat-icon">✓</div>
              <div>
                <span>AKTIF</span>
                <strong>{persentaseAktif.toLocaleString("id-ID")}%</strong>
              </div>
            </article>
          </section>

          <section className="siswa-table-card">
            <div className="siswa-table-scroll">
              <table className="siswa-table">
                <thead>
                  <tr>
                    <th>NISN / ID</th>
                    <th>NAMA LENGKAP</th>
                    <th>JENIS KELAMIN</th>
                    <th>KELAS</th>
                    <th>STATUS</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="siswa-empty">
                        Memuat data dari database...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={6} className="siswa-empty siswa-error">
                        {error}
                        <button onClick={loadData}>Coba Lagi</button>
                      </td>
                    </tr>
                  ) : paginatedSiswa.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="siswa-empty">
                        Tidak ada data siswa yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    paginatedSiswa.map((item) => (
                      <tr key={item._id}>
                        <td className="siswa-id">
                          {item._id.slice(-10).toUpperCase()}
                        </td>
                        <td>
                          <div className="siswa-name-cell">
                            <div className="siswa-row-avatar">
                              {getInitial(item.name)}
                            </div>
                            <strong>{item.name}</strong>
                          </div>
                        </td>
                        <td>{getGender(item.jenisKelamin)}</td>
                        <td>{getKelas(item.kelasId)}</td>
                        <td>
                          <span
                            className={`siswa-status ${
                              item.status === "Aktif"
                                ? "status-active"
                                : "status-inactive"
                            }`}
                          >
                            <span className="status-dot" />
                            {item.status || "Belum diatur"}
                          </span>
                        </td>
                        <td>
                          <span className="siswa-action-disabled" title="Hanya dapat melihat data">
                            ⋮
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="siswa-pagination">
              <span>
                Menampilkan {siswa.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
                {"–"}
                {Math.min(currentPage * PAGE_SIZE, siswa.length)} dari {siswa.length} siswa
              </span>

              <div className="pagination-buttons">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  aria-label="Halaman sebelumnya"
                >
                  ‹
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .slice(0, 5)
                  .map((page) => (
                    <button
                      key={page}
                      className={currentPage === page ? "selected" : ""}
                      onClick={() => goToPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  aria-label="Halaman berikutnya"
                >
                  ›
                </button>
              </div>
            </div>
          </section>

          <section className="siswa-bottom-grid">
            <article className="siswa-info-card">
              <h3>Pengumuman Akademik</h3>
              <p>
                Pantau informasi akademik dan kegiatan pembelajaran
                untuk kelas yang Anda ajar.
              </p>
              <Link href="/guru/laporan">Lihat Informasi →</Link>
            </article>

            <article className="siswa-info-card">
              <h3>Butuh Bantuan?</h3>
              <p>
                Jika terdapat data siswa yang tidak sesuai, hubungi
                administrator sekolah.
              </p>
              <Link href="/guru/bantuan">Pusat Bantuan</Link>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
}
