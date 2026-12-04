
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  FileText,
  CalendarDays,
  GraduationCap,
  LogOut,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ChevronDown,
  MoreVertical,
  TrendingUp,
  Clock,
  Menu,
  X,
} from "lucide-react";

import "./laporan.css";

type Mapel = {
  _id: string;
  nama: string;
  kode: string;
};

type Siswa = {
  _id: string;
  nama: string;
  email: string;
  kelas: string;
  kelasId: string;
  kehadiran: number | null;
  tugas: number | null;
  kuis: number | null;
  uts: number | null;
  uas: number | null;
  nilaiAkhir: number | null;
  status: string;
};

type LaporanResponse = {
  success: boolean;
  message?: string;
  guru?: { nama: string };
  mapel: Mapel[];
  selectedMapelId: string;
  siswa: Siswa[];
  stats: {
    jumlahSiswa: number;
    rataRata: number;
    ketuntasan: number;
    kelulusan: number;
    tuntas: number;
    remedial: number;
  };
};

const emptyStats = {
  jumlahSiswa: 0,
  rataRata: 0,
  ketuntasan: 0,
  kelulusan: 0,
  tuntas: 0,
  remedial: 0,
};

export default function LaporanGuruPage() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [mapel, setMapel] = useState<Mapel[]>([]);
  const [selectedMapelId, setSelectedMapelId] = useState("");
  const [stats, setStats] = useState(emptyStats);
  const [namaGuru, setNamaGuru] = useState("Guru");
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadData = useCallback(async (mapelId = "") => {
    try {
      setLoading(true);
      setError("");

      const query = mapelId
        ? `?mapelId=${encodeURIComponent(mapelId)}`
        : "";

      const response = await fetch(`/api/guru/laporan${query}`, {
        cache: "no-store",
        credentials: "same-origin",
      });

      const result: LaporanResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil laporan.");
      }

      setSiswa(result.siswa || []);
      setMapel(result.mapel || []);
      setStats(result.stats || emptyStats);
      setNamaGuru(result.guru?.nama || "Guru");
      setMessage(result.message || "");

      if (result.selectedMapelId) {
        setSelectedMapelId(result.selectedMapelId);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memuat laporan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const daftarKelas = useMemo(
    () => Array.from(new Set(siswa.map((item) => item.kelas))),
    [siswa]
  );

  const filteredSiswa = useMemo(() => {
    const keyword = search.toLowerCase();

    return siswa.filter((item) => {
      const cocokNama =
        item.nama.toLowerCase().includes(keyword);

      const cocokKelas =
        filterKelas === "semua" || item.kelas === filterKelas;

      return cocokNama && cocokKelas;
    });
  }, [siswa, search, filterKelas]);

  function ubahMapel(value: string) {
    setSelectedMapelId(value);
    loadData(value);
  }

  function exportCSV() {
    const rows = [
      [
        "Nama Siswa",
        "Kelas",
        "Kehadiran",
        "Tugas",
        "Kuis",
        "UTS",
        "UAS",
        "Nilai Akhir",
        "Status",
      ],
      ...filteredSiswa.map((item) => [
        item.nama,
        item.kelas,
        item.kehadiran ?? "-",
        item.tugas ?? "-",
        item.kuis ?? "-",
        item.uts ?? "-",
        item.uas ?? "-",
        item.nilaiAkhir ?? "-",
        item.status,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "laporan-akademik-guru.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function cetakLaporan() {
    window.print();
  }

  return (
    <div className="guru-laporan-app">
      <aside className={`guru-laporan-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="guru-brand">
          <div className="guru-brand-logo">L</div>
          <div>
            <strong>Luqman LMS</strong>
            <small>Learning Management</small>
          </div>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {namaGuru.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{namaGuru}</strong>
            <small>Guru</small>
          </div>
        </div>

        <nav className="guru-menu">
          <p className="menu-caption">MENU UTAMA</p>

          <Link href="/guru/dashboard" className="guru-menu-link">
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </Link>

          <Link href="/guru/siswa" className="guru-menu-link">
            <Users size={17} />
            <span>Data Siswa</span>
          </Link>

          <Link href="/guru/mata-pelajaran" className="guru-menu-link">
            <BookOpen size={17} />
            <span>Mata Pelajaran</span>
          </Link>

          <Link href="/guru/materi" className="guru-menu-link">
            <FileText size={17} />
            <span>Materi</span>
          </Link>

          <Link href="/guru/tugas" className="guru-menu-link">
            <ClipboardList size={17} />
            <span>Tugas</span>
          </Link>

          <Link href="/guru/penilaian" className="guru-menu-link">
            <GraduationCap size={17} />
            <span>Penilaian</span>
          </Link>

          <Link href="/guru/laporan" className="guru-menu-link active">
            <FileSpreadsheet size={17} />
            <span>Laporan</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <Link href="/guru/pengaturan" className="guru-menu-link">
            <CalendarDays size={17} />
            <span>Pengaturan</span>
          </Link>

          <Link href="/logout" className="guru-menu-link logout-link">
            <LogOut size={17} />
            <span>Keluar</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup sidebar"
        />
      )}

      <main className="guru-laporan-main">
        <header className="guru-laporan-topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>

          <div className="topbar-breadcrumb">
            <span>Guru</span>
            <span>/</span>
            <strong>Laporan Akademik</strong>
          </div>

          <div className="topbar-right">
            <button
              className="topbar-refresh"
              onClick={() => loadData(selectedMapelId)}
              title="Muat ulang"
            >
              <RefreshCw size={16} />
            </button>
            <div className="topbar-avatar">
              {namaGuru.charAt(0).toUpperCase()}
            </div>
            <span>{namaGuru}</span>
          </div>
        </header>

        <div className="guru-laporan-content">
          <section className="guru-laporan-heading">
            <div>
              <span className="heading-eyebrow">AKADEMIK / LAPORAN</span>
              <h1>Laporan Akademik</h1>
              <p>
                Pantau pencapaian akademik siswa dari kelas dan mata
                pelajaran yang kamu ajar.
              </p>
            </div>

            <div className="heading-buttons">
              <button
                className="report-button outline"
                onClick={() => loadData(selectedMapelId)}
              >
                <RefreshCw size={15} />
                Refresh
              </button>

              <button
                className="report-button green"
                onClick={cetakLaporan}
              >
                <FileText size={15} />
                Cetak Laporan
              </button>
            </div>
          </section>

          {error && (
            <div className="report-alert error">
              <span>{error}</span>
              <button onClick={() => loadData(selectedMapelId)}>
                Coba lagi
              </button>
            </div>
          )}

          {message && (
            <div className="report-alert info">{message}</div>
          )}

          <section className="report-filter-row">
            <div className="report-filter-label">
              <BookOpen size={17} />
              <span>Mata Pelajaran</span>
            </div>

            <div className="report-select-wrap">
              <select
                value={selectedMapelId}
                onChange={(event) => ubahMapel(event.target.value)}
                disabled={mapel.length === 0 || loading}
              >
                {mapel.length === 0 ? (
                  <option value="">Belum ada mata pelajaran</option>
                ) : (
                  mapel.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.nama} {item.kode ? `(${item.kode})` : ""}
                    </option>
                  ))
                )}
              </select>
              <ChevronDown size={16} />
            </div>

            <div className="report-select-wrap">
              <select
                value={filterKelas}
                onChange={(event) => setFilterKelas(event.target.value)}
              >
                <option value="semua">Semua Kelas</option>
                {daftarKelas.map((kelas) => (
                  <option value={kelas} key={kelas}>
                    {kelas}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} />
            </div>
          </section>

          <section className="report-overview-grid">
            <div className="report-panel semester-panel">
              <div className="report-panel-heading">
                <div>
                  <h2>Rekap Nilai Semester</h2>
                  <p>Ringkasan pencapaian siswa pada mata pelajaran terpilih</p>
                </div>
                <MoreVertical size={18} />
              </div>

              <div className="semester-metrics">
                <div className="semester-metric">
                  <span>Jumlah Siswa</span>
                  <strong className="metric-green">
                    {loading ? "..." : stats.jumlahSiswa}
                  </strong>
                  <small>Siswa di kelas yang diajar</small>
                </div>

                <div className="semester-metric">
                  <span>Rata-rata Nilai</span>
                  <strong className="metric-blue">
                    {loading ? "..." : stats.rataRata.toFixed(1)}
                  </strong>
                  <small>Nilai yang sudah tersedia</small>
                </div>

                <div className="semester-metric">
                  <span>Ketuntasan</span>
                  <strong className="metric-pink">
                    {loading ? "..." : `${stats.ketuntasan}%`}
                  </strong>
                  <small>Siswa mencapai nilai 75</small>
                </div>
              </div>
            </div>

            <div className="report-panel quick-download-panel">
              <div className="report-panel-heading">
                <div>
                  <h2>Download Cepat</h2>
                  <p>Unduh rekap akademik</p>
                </div>
                <Download size={18} />
              </div>

              <button className="quick-download-item" onClick={exportCSV}>
                <span className="quick-download-icon">
                  <FileSpreadsheet size={17} />
                </span>
                <span>
                  <strong>Generate CSV</strong>
                  <small>Data nilai siswa</small>
                </span>
                <Download size={15} />
              </button>

              <button className="quick-download-item" onClick={cetakLaporan}>
                <span className="quick-download-icon">
                  <FileText size={17} />
                </span>
                <span>
                  <strong>Cetak Laporan</strong>
                  <small>Versi siap cetak</small>
                </span>
                <Download size={15} />
              </button>
            </div>
          </section>

          <section className="report-panel individual-report-panel">
            <div className="individual-heading">
              <div>
                <h2>Laporan Individual Siswa</h2>
                <p>Detail pencapaian akademik setiap siswa</p>
              </div>

              <div className="individual-actions">
                <button className="report-button outline" onClick={exportCSV}>
                  <FileSpreadsheet size={15} />
                  Export CSV
                </button>
                <button className="report-button green" onClick={cetakLaporan}>
                  <Download size={15} />
                  Cetak Report
                </button>
              </div>
            </div>

            <div className="report-table-toolbar">
              <div className="report-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama siswa..."
                />
              </div>

              <span className="report-count">
                {filteredSiswa.length} siswa
              </span>
            </div>

            <div className="report-table-scroll">
              <table className="guru-report-table">
                <thead>
                  <tr>
                    <th>SISWA</th>
                    <th>KEHADIRAN</th>
                    <th>TUGAS</th>
                    <th>UTS</th>
                    <th>UAS</th>
                    <th>STATUS</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="report-empty">
                        Memuat data dari database...
                      </td>
                    </tr>
                  ) : filteredSiswa.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="report-empty">
                        Data siswa belum tersedia.
                      </td>
                    </tr>
                  ) : (
                    filteredSiswa.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="report-student">
                            <div className="report-student-avatar">
                              {item.nama.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <strong>{item.nama}</strong>
                              <small>{item.kelas}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          {item.kehadiran === null
                            ? "—"
                            : `${item.kehadiran}%`}
                        </td>
                        <td>{item.tugas ?? "—"}</td>
                        <td>{item.uts ?? "—"}</td>
                        <td>{item.uas ?? "—"}</td>

                        <td>
                          <span
                            className={`report-status ${
                              item.status === "Tuntas"
                                ? "is-tuntas"
                                : item.status === "Remedial"
                                ? "is-remedial"
                                : "is-pending"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <button
                            className="report-more-button"
                            title="Detail siswa"
                            onClick={() =>
                              window.alert(
                                `Nama: ${item.nama}\nKelas: ${item.kelas}\nNilai akhir: ${item.nilaiAkhir ?? "Belum ada"}`
                              )
                            }
                          >
                            <MoreVertical size={17} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="report-table-footer">
              <span>
                Menampilkan {filteredSiswa.length} dari {siswa.length} siswa
              </span>
              <span>Nilai tuntas: 75 atau lebih</span>
            </div>
          </section>

          <section className="report-bottom-grid">
            <div className="report-panel attendance-panel">
              <div className="report-panel-heading">
                <div>
                  <h2>Ringkasan Nilai</h2>
                  <p>Distribusi status akademik siswa</p>
                </div>
                <TrendingUp size={18} />
              </div>

              <div className="distribution-list">
                <div className="distribution-row">
                  <div>
                    <span className="distribution-dot green-dot" />
                    <span>Tuntas</span>
                  </div>
                  <strong>{stats.tuntas}</strong>
                </div>
                <div className="distribution-track">
                  <span
                    className="distribution-fill green-fill"
                    style={{
                      width: `${
                        stats.jumlahSiswa
                          ? (stats.tuntas / stats.jumlahSiswa) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="distribution-row">
                  <div>
                    <span className="distribution-dot pink-dot" />
                    <span>Remedial</span>
                  </div>
                  <strong>{stats.remedial}</strong>
                </div>
                <div className="distribution-track">
                  <span
                    className="distribution-fill pink-fill"
                    style={{
                      width: `${
                        stats.jumlahSiswa
                          ? (stats.remedial / stats.jumlahSiswa) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="distribution-row">
                  <div>
                    <span className="distribution-dot gray-dot" />
                    <span>Belum ada nilai</span>
                  </div>
                  <strong>
                    {stats.jumlahSiswa - stats.tuntas - stats.remedial}
                  </strong>
                </div>
              </div>
            </div>

            <div className="report-panel pending-panel">
              <div className="report-panel-heading">
                <div>
                  <h2>Laporan Tugas Pending</h2>
                  <p>Informasi pengumpulan tugas siswa</p>
                </div>
                <Clock size={18} />
              </div>

              <div className="pending-placeholder">
                <div className="pending-placeholder-icon">
                  <ClipboardList size={20} />
                </div>
                <div>
                  <strong>Data pengumpulan tugas</strong>
                  <p>
                    Belum dihubungkan dengan model pengumpulan tugas.
                  </p>
                </div>
              </div>

              <div className="pending-placeholder">
                <div className="pending-placeholder-icon blue">
                  <CalendarDays size={20} />
                </div>
                <div>
                  <strong>Data kehadiran</strong>
                  <p>
                    Belum dihubungkan dengan model presensi siswa.
                  </p>
                </div>
              </div>

              <Link href="/guru/tugas" className="pending-link">
                Lihat halaman tugas
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
