
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./siswa.css";

type Siswa = {
  _id: string;
  nama: string;
  email: string;
  kelas: string;
  kelasId: string;
  tingkat: string;
  jurusan: string;
  jenisKelamin: string;
  status: string;
  tanggalDaftar: string | null;
};

type Kelas = {
  _id: string;
  nama: string;
  tingkat?: string;
};

type Stats = {
  total: number;
  aktif: number;
  nonaktif: number;
};

type ApiResponse = {
  success: boolean;
  message?: string;
  siswa?: Siswa[];
  kelas?: Kelas[];
  stats?: Stats;
};

export default function DataSiswaAdmin() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);

  const [stats, setStats] = useState<Stats>({
    total: 0,
    aktif: 0,
    nonaktif: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("semua");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [halaman, setHalaman] = useState(1);

  const perHalaman = 8;

  // AMBIL DATA SISWA DARI API ADMIN
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/siswa", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        const responseText = await response.text();

        console.error(
          "RESPONS API BUKAN JSON:",
          response.status,
          responseText
        );

        throw new Error(
          `API tidak mengembalikan JSON. Status: ${response.status}. Periksa route API atau middleware.`
        );
      }

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Gagal mengambil data (${response.status})`
        );
      }

      setSiswa(data.siswa || []);
      setKelas(data.kelas || []);

      setStats(
        data.stats || {
          total: 0,
          aktif: 0,
          nonaktif: 0,
        }
      );
    } catch (err) {
      console.error("LOAD DATA SISWA ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data siswa."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // FILTER DATA
  const dataFilter = useMemo(() => {
    return siswa.filter((item) => {
      const cocokSearch =
        item.nama.toLowerCase().includes(search.toLowerCase()) ||
        item.email.toLowerCase().includes(search.toLowerCase());

      const cocokKelas =
        filterKelas === "semua" ||
        item.kelasId === filterKelas;

      const cocokStatus =
        filterStatus === "semua" ||
        item.status.toLowerCase() === filterStatus.toLowerCase();

      return cocokSearch && cocokKelas && cocokStatus;
    });
  }, [siswa, search, filterKelas, filterStatus]);

  // PAGINATION
  const totalHalaman = Math.max(
    1,
    Math.ceil(dataFilter.length / perHalaman)
  );

  const halamanAktif = Math.min(halaman, totalHalaman);

  const dataHalaman = dataFilter.slice(
    (halamanAktif - 1) * perHalaman,
    halamanAktif * perHalaman
  );

  // EKSPOR CSV
  function eksporCSV() {
    const rows = [
      [
        "Nama Siswa",
        "Email",
        "Kelas",
        "Tingkat",
        "Jurusan",
        "Jenis Kelamin",
        "Status",
      ],
      ...dataFilter.map((item) => [
        item.nama,
        item.email,
        item.kelas,
        item.tingkat,
        item.jurusan,
        item.jenisKelamin,
        item.status,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "data-siswa.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  // RESET FILTER
  function resetFilter() {
    setSearch("");
    setFilterKelas("semua");
    setFilterStatus("semua");
    setHalaman(1);
  }

  return (
    <div className="siswa-app">
      <main className="siswa-main">

        {/* HEADER HALAMAN */}
        <header className="siswa-page-header">
          <div>
            <small>LMS / Administration</small>
            <h1>Manajemen Data Siswa</h1>
          </div>

          <div className="siswa-admin-profile">
            <span>AD</span>
            <div>
              <strong>Administrator</strong>
              <small>Super Admin</small>
            </div>
          </div>
        </header>

        {/* KONTEN */}
        <section className="siswa-content">

          {/* JUDUL DAN EKSPOR */}
          <div className="siswa-heading">
            <div>
              <h2>Data Siswa</h2>
              <p>
                Lihat dan pantau seluruh data siswa yang terdaftar di LMS.
              </p>
            </div>

            <button
              className="siswa-export-button"
              onClick={eksporCSV}
              disabled={dataFilter.length === 0}
            >
              ↓ Ekspor Data
            </button>
          </div>

          {/* STATISTIK */}
          <div className="siswa-stat-grid">

            <div className="siswa-stat-card">
              <div className="siswa-stat-icon blue">♙</div>
              <small>Total Siswa</small>
              <strong>{stats.total}</strong>
              <span>Seluruh siswa terdaftar</span>
            </div>

            <div className="siswa-stat-card">
              <div className="siswa-stat-icon green">✓</div>
              <small>Siswa Aktif</small>
              <strong>{stats.aktif}</strong>
              <span>Siswa dengan status aktif</span>
            </div>

            <div className="siswa-stat-card">
              <div className="siswa-stat-icon red">!</div>
              <small>Siswa Nonaktif</small>
              <strong>{stats.nonaktif}</strong>
              <span>Siswa dengan status nonaktif</span>
            </div>

            <div className="siswa-stat-card">
              <div className="siswa-stat-icon purple">▣</div>
              <small>Jumlah Kelas</small>
              <strong>{kelas.length}</strong>
              <span>Kelas terdaftar</span>
            </div>

          </div>

          {/* TABEL DATA SISWA */}
          <section className="siswa-table-panel">

            <div className="siswa-table-heading">
              <div>
                <h2>Daftar Siswa</h2>
                <p>Data seluruh siswa yang tersimpan di database.</p>
              </div>

              <button
                className="siswa-refresh-button"
                onClick={loadData}
                disabled={loading}
              >
                ↻ Perbarui
              </button>
            </div>

            {/* FILTER */}
            <div className="siswa-filter-row">

              <div className="siswa-filter-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Cari nama atau email..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setHalaman(1);
                  }}
                />
              </div>

              <select
                value={filterKelas}
                onChange={(event) => {
                  setFilterKelas(event.target.value);
                  setHalaman(1);
                }}
              >
                <option value="semua">Semua Kelas</option>

                {kelas.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.nama}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(event) => {
                  setFilterStatus(event.target.value);
                  setHalaman(1);
                }}
              >
                <option value="semua">Semua Status</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>

              <button
                className="siswa-reset-button"
                onClick={resetFilter}
              >
                Reset
              </button>

            </div>

            {/* PESAN ERROR */}
            {error && (
              <div className="siswa-error">
                <strong>Gagal memuat data siswa</strong>
                <p>{error}</p>
                <button onClick={loadData}>Coba Lagi</button>
              </div>
            )}

            {/* TABEL */}
            <div className="siswa-table-scroll">
              <table className="siswa-table">

                <thead>
                  <tr>
                    <th>NO</th>
                    <th>NAMA SISWA</th>
                    <th>EMAIL</th>
                    <th>KELAS</th>
                    <th>JURUSAN</th>
                    <th>JENIS KELAMIN</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="siswa-table-message">
                        Memuat data siswa...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={7} className="siswa-table-message">
                        Data belum dapat ditampilkan.
                      </td>
                    </tr>
                  ) : dataHalaman.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="siswa-table-message">
                        Tidak ada siswa yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    dataHalaman.map((item, index) => (
                      <tr key={item._id}>
                        <td>
                          {(halamanAktif - 1) * perHalaman + index + 1}
                        </td>

                        <td>
                          <div className="siswa-name-cell">
                            <span>
                              {item.nama.slice(0, 2).toUpperCase()}
                            </span>
                            <strong>{item.nama}</strong>
                          </div>
                        </td>

                        <td>{item.email}</td>
                        <td>{item.kelas}</td>
                        <td>{item.jurusan}</td>
                        <td>{item.jenisKelamin}</td>

                        <td>
                          <span
                            className={`siswa-status ${
                              item.status.toLowerCase() === "aktif"
                                ? "aktif"
                                : "nonaktif"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

              </table>
            </div>

            {/* PAGINATION */}
            <div className="siswa-pagination">

              <small>
                Menampilkan{" "}
                {dataFilter.length === 0
                  ? 0
                  : (halamanAktif - 1) * perHalaman + 1}
                {"–"}
                {Math.min(
                  halamanAktif * perHalaman,
                  dataFilter.length
                )}{" "}
                dari {dataFilter.length} siswa
              </small>

              <div>
                <button
                  disabled={halamanAktif <= 1}
                  onClick={() => setHalaman((value) => value - 1)}
                >
                  Sebelumnya
                </button>

                {Array.from(
                  { length: totalHalaman },
                  (_, index) => index + 1
                ).map((item) => (
                  <button
                    key={item}
                    className={halamanAktif === item ? "current" : ""}
                    onClick={() => setHalaman(item)}
                  >
                    {item}
                  </button>
                ))}

                <button
                  disabled={halamanAktif >= totalHalaman}
                  onClick={() => setHalaman((value) => value + 1)}
                >
                  Selanjutnya
                </button>
              </div>

            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
