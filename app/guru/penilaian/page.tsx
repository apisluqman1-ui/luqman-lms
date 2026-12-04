
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  FileText,
  Star,
  ChartColumn,
  UserCog,
  CircleHelp,
  LogOut,
  Bell,
  Settings,
  Search,
  Plus,
  Download,
  Pencil,
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  TrendingUp,
} from "lucide-react";

import "./penilaian.css";

type Siswa = {
  _id: string;
  nama: string;
  email: string;
  kelas: string;
  kelasId: string;
  nilaiId: string | null;
  nilaiTugas: number | null;
  nilaiKuis: number | null;
  nilaiUjian: number | null;
  nilaiAkhir: number | null;
  status: string;
  catatan: string;
};

type Mapel = {
  _id: string;
  nama: string;
  kode: string;
};

type Stats = {
  jumlahSiswa: number;
  rataRata: number;
  tuntas: number;
  remedial: number;
};

export default function PenilaianPage() {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [mapel, setMapel] = useState<Mapel[]>([]);
  const [selectedMapelId, setSelectedMapelId] = useState("");

  const [stats, setStats] = useState<Stats>({
    jumlahSiswa: 0,
    rataRata: 0,
    tuntas: 0,
    remedial: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("Semua Kelas");
  const [halaman, setHalaman] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSiswa, setSelectedSiswa] = useState<Siswa | null>(null);

  const [form, setForm] = useState({
    nilaiTugas: "",
    nilaiKuis: "",
    nilaiUjian: "",
    catatan: "",
  });

  // ========================================
  // LOAD DATA API
  // ========================================
  const loadData = useCallback(async (mapelId?: string) => {
    try {
      setLoading(true);

      const query = mapelId
        ? `?mapelId=${encodeURIComponent(mapelId)}`
        : "";

      const response = await fetch(
        `/api/guru/penilaian${query}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
        }
      );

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
          `API penilaian tidak ditemukan atau tidak mengembalikan JSON. HTTP ${response.status}. Periksa app/api/guru/penilaian/route.ts.`
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Gagal mengambil data penilaian."
        );
      }

      setSiswa(data.siswa || []);
      setMapel(data.mapel || []);
      setSelectedMapelId(data.selectedMapelId || "");

      setStats(
        data.stats || {
          jumlahSiswa: 0,
          rataRata: 0,
          tuntas: 0,
          remedial: 0,
        }
      );
    } catch (error) {
      console.error("LOAD PENILAIAN ERROR:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data penilaian."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ========================================
  // GANTI MATA PELAJARAN
  // ========================================
  function handleMapelChange(mapelId: string) {
    setSelectedMapelId(mapelId);
    setHalaman(1);
    setFilterKelas("Semua Kelas");
    loadData(mapelId);
  }

  // ========================================
  // FILTER SISWA
  // ========================================
  const daftarKelas = useMemo(() => {
    const kelasUnik = Array.from(
      new Set(siswa.map((item) => item.kelas))
    );

    return ["Semua Kelas", ...kelasUnik];
  }, [siswa]);

  const filteredSiswa = useMemo(() => {
    return siswa.filter((item) => {
      const cocokSearch =
        item.nama.toLowerCase().includes(search.toLowerCase()) ||
        item.email.toLowerCase().includes(search.toLowerCase());

      const cocokKelas =
        filterKelas === "Semua Kelas" ||
        item.kelas === filterKelas;

      return cocokSearch && cocokKelas;
    });
  }, [siswa, search, filterKelas]);

  const perHalaman = 5;

  const totalHalaman = Math.max(
    1,
    Math.ceil(filteredSiswa.length / perHalaman)
  );

  const dataHalaman = filteredSiswa.slice(
    (halaman - 1) * perHalaman,
    halaman * perHalaman
  );

  // ========================================
  // MODAL TAMBAH / EDIT
  // ========================================
  function bukaForm(item?: Siswa) {
    setSelectedSiswa(item || null);

    setForm({
      nilaiTugas:
        item?.nilaiTugas !== null && item?.nilaiTugas !== undefined
          ? String(item.nilaiTugas)
          : "",
      nilaiKuis:
        item?.nilaiKuis !== null && item?.nilaiKuis !== undefined
          ? String(item.nilaiKuis)
          : "",
      nilaiUjian:
        item?.nilaiUjian !== null && item?.nilaiUjian !== undefined
          ? String(item.nilaiUjian)
          : "",
      catatan: item?.catatan || "",
    });

    setModalOpen(true);
  }

  // ========================================
  // SIMPAN NILAI
  // ========================================
  async function simpanNilai(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!selectedSiswa) {
      alert("Pilih siswa terlebih dahulu.");
      return;
    }

    if (!selectedMapelId) {
      alert("Mata pelajaran belum tersedia.");
      return;
    }

    const angka = [
      form.nilaiTugas,
      form.nilaiKuis,
      form.nilaiUjian,
    ];

    const valid = angka.every((value) => {
      if (value.trim() === "") return false;

      const number = Number(value);

      return (
        Number.isFinite(number) &&
        number >= 0 &&
        number <= 100
      );
    });

    if (!valid) {
      alert("Isi semua nilai dengan angka 0 sampai 100.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/guru/penilaian", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          siswaId: selectedSiswa._id,
          mapelId: selectedMapelId,
          nilaiTugas: Number(form.nilaiTugas),
          nilaiKuis: Number(form.nilaiKuis),
          nilaiUjian: Number(form.nilaiUjian),
          catatan: form.catatan,
        }),
      });

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          `Respons penyimpanan bukan JSON. HTTP ${response.status}.`
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Gagal menyimpan nilai."
        );
      }

      setModalOpen(false);
      await loadData(selectedMapelId);

      alert("Nilai siswa berhasil disimpan.");
    } catch (error) {
      console.error("SIMPAN NILAI ERROR:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan nilai."
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // EXPORT CSV
  // ========================================
  function exportCSV() {
    const rows = [
      [
        "Nama Siswa",
        "Kelas",
        "Nilai Tugas",
        "Nilai Kuis",
        "Nilai Ujian",
        "Nilai Akhir",
        "Status",
      ],
      ...filteredSiswa.map((item) => [
        item.nama,
        item.kelas,
        item.nilaiTugas ?? "-",
        item.nilaiKuis ?? "-",
        item.nilaiUjian ?? "-",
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
    link.download = "laporan-penilaian.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  // ========================================
  // DISTRIBUSI NILAI
  // ========================================
  const distribusi = [
    {
      label: "0–59",
      jumlah: siswa.filter(
        (item) =>
          item.nilaiAkhir !== null &&
          item.nilaiAkhir < 60
      ).length,
    },
    {
      label: "60–74",
      jumlah: siswa.filter(
        (item) =>
          item.nilaiAkhir !== null &&
          item.nilaiAkhir >= 60 &&
          item.nilaiAkhir < 75
      ).length,
    },
    {
      label: "75–89",
      jumlah: siswa.filter(
        (item) =>
          item.nilaiAkhir !== null &&
          item.nilaiAkhir >= 75 &&
          item.nilaiAkhir < 90
      ).length,
    },
    {
      label: "90–100",
      jumlah: siswa.filter(
        (item) =>
          item.nilaiAkhir !== null &&
          item.nilaiAkhir >= 90
      ).length,
    },
  ];

  const maxDistribusi = Math.max(
    1,
    ...distribusi.map((item) => item.jumlah)
  );

  return (
    <div className="nilai-app">
      {/* SIDEBAR */}
      <aside className="nilai-sidebar">
        <div className="nilai-brand">Luqman LMS</div>

        <nav className="nilai-nav">
          <a href="/guru/dashboard">
            <LayoutDashboard /> Dashboard
          </a>

          <a href="/guru/siswa">
            <Users /> Data Siswa
          </a>

          <a href="/guru/mapel">
            <BookOpen /> Mata Pelajaran
          </a>

          <a href="/guru/materi">
            <FileText /> Materi
          </a>

          <a href="/guru/tugas">
            <ClipboardList /> Tugas
          </a>

          <a className="active" href="/guru/penilaian">
            <Star /> Penilaian
          </a>

          <a href="/guru/laporan">
            <ChartColumn /> Laporan
          </a>

          <a href="/guru/manajemen-user">
            <UserCog /> Manajemen User
          </a>
        </nav>

        <div className="nilai-sidebar-bottom">
          <a href="#">
            <CircleHelp /> Pusat Bantuan
          </a>

          <a className="logout" href="/login">
            <LogOut /> Logout
          </a>
        </div>
      </aside>

      {/* MAIN */}
      <main className="nilai-main">
        <header className="nilai-header">
          <div className="nilai-search">
            <Search size={16} />

            <input
              placeholder="Cari data penilaian..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setHalaman(1);
              }}
            />
          </div>

          <div className="nilai-header-right">
            <Bell size={17} />
            <Settings size={17} />

            <div className="nilai-profile">
              <div className="nilai-avatar">GR</div>

              <div>
                <b>Guru</b>
                <small>Administrator</small>
              </div>
            </div>
          </div>
        </header>

        <section className="nilai-content">
          {/* TITLE */}
          <div className="nilai-title-row">
            <div>
              <h1>Penilaian &amp; Grading</h1>
              <p>
                Ringkasan performa akademik siswa periode berjalan.
              </p>
            </div>

            <div className="nilai-actions">
              <button
                className="btn-outline"
                onClick={exportCSV}
                type="button"
              >
                <Download size={14} />
                Ekspor Laporan
              </button>

              <button
                className="btn-green"
                onClick={() => bukaForm()}
                type="button"
              >
                <Plus size={15} />
                Tambah Nilai
              </button>
            </div>
          </div>

          {/* DROPDOWN MATA PELAJARAN */}
          <div className="nilai-mapel-filter">
            <label htmlFor="mapel-select">
              Mata Pelajaran
            </label>

            <div className="nilai-mapel-select-wrapper">
              <select
                id="mapel-select"
                value={selectedMapelId}
                disabled={loading || mapel.length === 0}
                onChange={(event) =>
                  handleMapelChange(event.target.value)
                }
              >
                {mapel.length === 0 ? (
                  <option value="">
                    {loading
                      ? "Memuat mata pelajaran..."
                      : "Belum ada mata pelajaran"}
                  </option>
                ) : (
                  <>
                    <option value="" disabled>
                      Pilih mata pelajaran
                    </option>

                    {mapel.map((item) => (
                      <option
                        key={item._id}
                        value={item._id}
                      >
                        {item.nama}
                        {item.kode ? ` (${item.kode})` : ""}
                      </option>
                    ))}
                  </>
                )}
              </select>

              <ChevronDown
                className="nilai-mapel-chevron"
                size={18}
              />
            </div>

            {mapel.length === 0 && !loading && (
              <small className="nilai-mapel-hint">
                Mata pelajaran yang ditugaskan kepada Anda
                belum tersedia.
              </small>
            )}
          </div>

          {/* SUMMARY */}
          <div className="nilai-summary">
            <div className="summary-card rata-card">
              <span>Rata-rata Kelas</span>

              <strong>{stats.rataRata.toFixed(1)}</strong>

              <TrendingUp
                className="summary-icon"
                size={19}
              />

              <small>
                Dari {stats.jumlahSiswa} siswa
              </small>

              <div className="progress-track">
                <div
                  style={{
                    width: `${Math.min(stats.rataRata, 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="summary-card distribusi-card">
              <span>Distribusi Nilai</span>

              <div className="distribution">
                {distribusi.map((item) => (
                  <div
                    className="distribution-item"
                    key={item.label}
                  >
                    <div className="distribution-bar">
                      <div
                        style={{
                          height: `${
                            (item.jumlah / maxDistribusi) * 100
                          }%`,
                        }}
                      />
                    </div>

                    <b>{item.jumlah}</b>
                    <small>{item.label}</small>
                  </div>
                ))}
              </div>
            </div>

            <div className="summary-card quiz-running">
              <span>Ringkasan Nilai</span>

              <strong>
                {stats.tuntas} Tuntas
                <br />
                {stats.remedial} Remedial
              </strong>

              <small>Ketuntasan nilai siswa</small>

              <button
                type="button"
                onClick={() => {
                  setFilterKelas("Semua Kelas");
                  setSearch("");
                }}
              >
                Lihat Semua Siswa
              </button>
            </div>
          </div>

          {/* TABEL NILAI */}
          <section className="nilai-table-card">
            <div className="table-heading">
              <h2>Data Nilai Siswa</h2>

              <div className="table-tools">
                <select
                  value={filterKelas}
                  onChange={(event) => {
                    setFilterKelas(event.target.value);
                    setHalaman(1);
                  }}
                >
                  {daftarKelas.map((kelas) => (
                    <option key={kelas} value={kelas}>
                      {kelas}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  title="Reset filter"
                  onClick={() => {
                    setFilterKelas("Semua Kelas");
                    setSearch("");
                    setHalaman(1);
                  }}
                >
                  <Filter size={15} />
                </button>
              </div>
            </div>

            <div className="nilai-table-scroll">
              <table className="nilai-table">
                <thead>
                  <tr>
                    <th>MAHASISWA</th>
                    <th>TUGAS</th>
                    <th>KUIS</th>
                    <th>UJIAN TENGAH</th>
                    <th>NILAI AKHIR</th>
                    <th>STATUS</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="empty-row">
                        Memuat data penilaian...
                      </td>
                    </tr>
                  ) : dataHalaman.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-row">
                        Belum ada data siswa untuk ditampilkan.
                      </td>
                    </tr>
                  ) : (
                    dataHalaman.map((item, index) => (
                      <tr key={item._id}>
                        <td>
                          <div className="student-cell">
                            <div
                              className={`student-avatar avatar-${index % 4}`}
                            >
                              {item.nama
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>

                            <div>
                              <b>{item.nama}</b>
                              <small>{item.kelas}</small>
                            </div>
                          </div>
                        </td>

                        <td>{item.nilaiTugas ?? "-"}</td>
                        <td>{item.nilaiKuis ?? "-"}</td>
                        <td>{item.nilaiUjian ?? "-"}</td>
                        <td>{item.nilaiAkhir ?? "-"}</td>

                        <td>
                          <span
                            className={`status-pill ${
                              item.status === "TUNTAS"
                                ? "tuntas"
                                : item.status === "REMIDIAL"
                                ? "remedial"
                                : ""
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <button
                            className="edit-btn"
                            type="button"
                            title="Edit nilai"
                            onClick={() => bukaForm(item)}
                          >
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="nilai-pagination">
              <small>
                Menampilkan {dataHalaman.length} dari{" "}
                {filteredSiswa.length} siswa
              </small>

              <div>
                <button
                  type="button"
                  disabled={halaman <= 1}
                  onClick={() => setHalaman((p) => p - 1)}
                >
                  <ChevronLeft size={15} />
                  Sebelumnya
                </button>

                <span>
                  {halaman} / {totalHalaman}
                </span>

                <button
                  type="button"
                  disabled={halaman >= totalHalaman}
                  onClick={() => setHalaman((p) => p + 1)}
                >
                  Selanjutnya
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </section>
        </section>
      </main>

      {/* MODAL TAMBAH / EDIT NILAI */}
      {modalOpen && (
        <div
          className="nilai-modal-backdrop"
          onClick={() => setModalOpen(false)}
        >
          <form
            className="nilai-modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={simpanNilai}
          >
            <div className="modal-heading">
              <div>
                <h2>
                  {selectedSiswa
                    ? "Edit Nilai Siswa"
                    : "Tambah Nilai Siswa"}
                </h2>

                <p>
                  {selectedSiswa
                    ? selectedSiswa.nama
                    : "Pilih siswa untuk mengisi nilai."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            {!selectedSiswa && (
              <label>
                Pilih Siswa

                <select
                  required
                  value=""
                  onChange={(event) => {
                    const found = siswa.find(
                      (item) => item._id === event.target.value
                    );

                    if (found) {
                      setSelectedSiswa(found);

                      setForm({
                        nilaiTugas:
                          found.nilaiTugas !== null
                            ? String(found.nilaiTugas)
                            : "",
                        nilaiKuis:
                          found.nilaiKuis !== null
                            ? String(found.nilaiKuis)
                            : "",
                        nilaiUjian:
                          found.nilaiUjian !== null
                            ? String(found.nilaiUjian)
                            : "",
                        catatan: found.catatan || "",
                      });
                    }
                  }}
                >
                  <option value="">-- Pilih siswa --</option>

                  {siswa.map((item) => (
                    <option
                      value={item._id}
                      key={item._id}
                    >
                      {item.nama} — {item.kelas}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Nilai Tugas (0–100)

              <input
                type="number"
                min="0"
                max="100"
                required
                value={form.nilaiTugas}
                onChange={(event) =>
                  setForm({
                    ...form,
                    nilaiTugas: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Nilai Kuis (0–100)

              <input
                type="number"
                min="0"
                max="100"
                required
                value={form.nilaiKuis}
                onChange={(event) =>
                  setForm({
                    ...form,
                    nilaiKuis: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Nilai Ujian (0–100)

              <input
                type="number"
                min="0"
                max="100"
                required
                value={form.nilaiUjian}
                onChange={(event) =>
                  setForm({
                    ...form,
                    nilaiUjian: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Catatan Guru

              <textarea
                rows={3}
                value={form.catatan}
                onChange={(event) =>
                  setForm({
                    ...form,
                    catatan: event.target.value,
                  })
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="btn-green"
                disabled={saving || !selectedSiswa}
              >
                {saving ? "Menyimpan..." : "Simpan Nilai"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
