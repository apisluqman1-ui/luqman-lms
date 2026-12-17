
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  CheckCircle2,
  XCircle,
  UserPlus,
  Search,
  SlidersHorizontal,
  Pencil,
  History,
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  FileText,
  ClipboardList,
  Star,
  BarChart3,
  Bell,
  Settings,
  CircleHelp,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import "./manajemen-user.css";

type Siswa = {
  _id: string;
  name: string;
  email: string;
  nis?: string;
  kelas?: string;
  status: string;
  lastLogin?: string | null;
};

type DashboardData = {
  success: boolean;
  message?: string;
  stats: {
    total: number;
    aktif: number;
    inaktif: number;
    mingguIni: number;
  };
  siswa: Siswa[];
};

export default function ManajemenUserPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [page, setPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedSiswa, setSelectedSiswa] = useState<Siswa | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    nis: "",
    kelas: "",
    password: "",
  });

  const limit = 3;

  async function fetchSiswa() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/guru/manajemen-user", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data siswa.");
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

  useEffect(() => {
    fetchSiswa();
  }, []);

  const filteredSiswa = useMemo(() => {
    const rows = data?.siswa || [];

    return rows.filter((siswa) => {
      const keyword = search.toLowerCase();

      const cocokSearch =
        siswa.name.toLowerCase().includes(keyword) ||
        siswa.email.toLowerCase().includes(keyword) ||
        (siswa.nis || "").toLowerCase().includes(keyword);

      const cocokStatus =
        filterStatus === "Semua" ||
        siswa.status.toLowerCase() === filterStatus.toLowerCase();

      return cocokSearch && cocokStatus;
    });
  }, [data, search, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredSiswa.length / limit));

  const displayedSiswa = filteredSiswa.slice(
    (page - 1) * limit,
    page * limit
  );

  function openTambah() {
    setSelectedSiswa(null);
    setForm({
      name: "",
      email: "",
      nis: "",
      kelas: "",
      password: "",
    });
    setShowModal(true);
  }

  function openEdit(siswa: Siswa) {
    setSelectedSiswa(siswa);
    setForm({
      name: siswa.name,
      email: siswa.email,
      nis: siswa.nis || "",
      kelas: siswa.kelas || "",
      password: "",
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      const response = await fetch("/api/guru/manajemen-user", {
        method: selectedSiswa ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          id: selectedSiswa?._id,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        alert(result.message || "Gagal menyimpan data.");
        return;
      }

      alert(result.message);
      setShowModal(false);
      await fetchSiswa();
    } catch {
      alert("Terjadi kesalahan saat menyimpan data.");
    }
  }

  async function handleToggleStatus(siswa: Siswa) {
    const statusBaru =
      siswa.status.toLowerCase() === "aktif" ? "Nonaktif" : "Aktif";

    if (!confirm(`Ubah status ${siswa.name} menjadi ${statusBaru}?`)) {
      return;
    }

    try {
      const response = await fetch("/api/guru/manajemen-user", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: siswa._id,
          status: statusBaru,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        alert(result.message || "Gagal mengubah status.");
        return;
      }

      await fetchSiswa();
    } catch {
      alert("Terjadi kesalahan saat mengubah status.");
    }
  }

  function formatLogin(value?: string | null) {
    if (!value) return "Belum pernah";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Belum diketahui";

    const diff = Date.now() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return "Baru saja";
    if (hours < 24) return `${hours} jam yang lalu`;

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mu-layout">
      <aside className="mu-sidebar">
        <div className="mu-brand">
          <strong>Luqman LMS</strong>
          <span>Portal Akademik</span>
        </div>

        <nav className="mu-navigation">
          <a href="/guru/dashboard">
            <LayoutDashboard /> Dashboard
          </a>
          <a href="/guru/siswa">
            <GraduationCap /> Data Siswa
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
          <a href="/guru/penilaian">
            <Star /> Penilaian
          </a>
          <a href="/guru/laporan">
            <BarChart3 /> Laporan
          </a>
          <a className="active" href="/guru/manajemen-user">
            <Users /> Manajemen User
          </a>
        </nav>

        <div className="mu-sidebar-bottom">
          <a href="/guru/bantuan">
            <CircleHelp /> Pusat Bantuan
          </a>
          <button
            onClick={() => {
              window.location.href = "/api/auth/logout";
            }}
          >
            <LogOut /> Logout
          </button>
        </div>
      </aside>

      <main className="mu-main">
        <header className="mu-topbar">
          <h1>Manajemen User</h1>

          <div className="mu-topbar-right">
            <button className="mu-icon-button" aria-label="Notifikasi">
              <Bell size={17} />
            </button>
            <button className="mu-icon-button" aria-label="Pengaturan">
              <Settings size={17} />
            </button>
            <div className="mu-profile">
              <div>
                <strong>Bpk. Guru</strong>
                <span>Guru</span>
              </div>
              <div className="mu-avatar">G</div>
            </div>
          </div>
        </header>

        <section className="mu-content">
          <div className="mu-stat-grid">
            <div className="mu-stat-card">
              <div className="mu-stat-icon green">
                <Users />
              </div>
              <div>
                <span>TOTAL SISWA</span>
                <strong>{data?.stats.total ?? 0}</strong>
              </div>
            </div>

            <div className="mu-stat-card">
              <div className="mu-stat-icon blue">
                <CheckCircle2 />
              </div>
              <div>
                <span>AKTIF</span>
                <strong>{data?.stats.aktif ?? 0}</strong>
              </div>
            </div>

            <div className="mu-stat-card">
              <div className="mu-stat-icon red">
                <XCircle />
              </div>
              <div>
                <span>INAKTIF</span>
                <strong>{data?.stats.inaktif ?? 0}</strong>
              </div>
            </div>

            <div className="mu-stat-card">
              <div className="mu-stat-icon gray">
                <UserPlus />
              </div>
              <div>
                <span>MINGGU INI</span>
                <strong>+{data?.stats.mingguIni ?? 0}</strong>
              </div>
            </div>
          </div>

          <section className="mu-table-card">
            <div className="mu-toolbar">
              <div className="mu-search">
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Cari nama atau NISN siswa..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className="mu-toolbar-actions">
                <div className="mu-filter-wrapper">
                  <button
                    className="mu-filter-button"
                    onClick={() => setShowFilter(!showFilter)}
                  >
                    <SlidersHorizontal size={14} />
                    Filter Status
                  </button>

                  {showFilter && (
                    <div className="mu-filter-menu">
                      {["Semua", "Aktif", "Nonaktif"].map((status) => (
                        <button
                          key={status}
                          onClick={() => {
                            setFilterStatus(status);
                            setPage(1);
                            setShowFilter(false);
                          }}
                        >
                          {status}
                          {filterStatus === status ? " ✓" : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button className="mu-add-button" onClick={openTambah}>
                  <span>＋</span> Tambah Siswa
                </button>
              </div>
            </div>

            {error && <div className="mu-error">{error}</div>}

            <div className="mu-table-scroll">
              <table className="mu-table">
                <thead>
                  <tr>
                    <th>SISWA</th>
                    <th>NISN</th>
                    <th>EMAIL</th>
                    <th>STATUS</th>
                    <th>TERAKHIR LOGIN</th>
                    <th>AKSI</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="mu-empty">
                        Memuat data siswa...
                      </td>
                    </tr>
                  ) : displayedSiswa.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="mu-empty">
                        Data siswa tidak ditemukan.
                      </td>
                    </tr>
                  ) : (
                    displayedSiswa.map((siswa) => (
                      <tr key={siswa._id}>
                        <td>
                          <div className="mu-student">
                            <div className="mu-student-avatar">
                              {siswa.name
                                .split(" ")
                                .map((word) => word[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <strong>{siswa.name}</strong>
                              <span>Kelas {siswa.kelas || "-"}</span>
                            </div>
                          </div>
                        </td>

                        <td>{siswa.nis || "-"}</td>
                        <td>{siswa.email}</td>

                        <td>
                          <span
                            className={`mu-status ${
                              siswa.status.toLowerCase() === "aktif"
                                ? "aktif"
                                : "nonaktif"
                            }`}
                          >
                            {siswa.status}
                          </span>
                        </td>

                        <td>{formatLogin(siswa.lastLogin)}</td>

                        <td>
                          <div className="mu-actions">
                            <button
                              title="Edit siswa"
                              onClick={() => openEdit(siswa)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              title="Ubah status siswa"
                              onClick={() => handleToggleStatus(siswa)}
                            >
                              <History size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mu-table-footer">
              <span>
                Menampilkan {displayedSiswa.length} dari{" "}
                {filteredSiswa.length} siswa
              </span>

              <div className="mu-pagination">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <span>{page}</span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </section>
        </section>
      </main>

      {showModal && (
        <div
          className="mu-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <form className="mu-modal" onSubmit={handleSubmit}>
            <div className="mu-modal-header">
              <div>
                <h2>{selectedSiswa ? "Edit Siswa" : "Tambah Siswa"}</h2>
                <p>Lengkapi informasi akun siswa.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup"
              >
                <X />
              </button>
            </div>

            <label>Nama lengkap</label>
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Nama siswa"
            />

            <label>Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              placeholder="nama@email.com"
            />

            <label>NISN</label>
            <input
              value={form.nis}
              onChange={(e) =>
                setForm({ ...form, nis: e.target.value })
              }
              placeholder="Nomor induk siswa"
            />

            <label>Kelas</label>
            <input
              value={form.kelas}
              onChange={(e) =>
                setForm({ ...form, kelas: e.target.value })
              }
              placeholder="Contoh: XI-A"
            />

            {!selectedSiswa && (
              <>
                <label>Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Minimal 6 karakter"
                />
              </>
            )}

            <div className="mu-modal-actions">
              <button
                type="button"
                className="mu-cancel-button"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>
              <button type="submit" className="mu-save-button">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
