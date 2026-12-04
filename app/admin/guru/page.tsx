
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./guru.css";

type Pilihan = {
  _id: string;
  nama: string;
  tingkat?: string;
  kode?: string;
};

type Guru = {
  _id?: string;
  id: string;
  name: string;
  email: string;
  nip: string;
  departemen: string;
  bebanJam: number;
  status: string;
  kelasDiajar: Pilihan[];
  mapelDiajar: Pilihan[];
  isWaliKelas: boolean;
  kelasWaliId: Pilihan | string | null;
};

type FormData = {
  name: string;
  email: string;
  password: string;
  nip: string;
  departemen: string;
  bebanJam: string;
  status: string;
  kelasDiajar: string[];
  mapelDiajar: string[];
  isWaliKelas: boolean;
  kelasWaliId: string;
};

const initialForm: FormData = {
  name: "",
  email: "",
  password: "",
  nip: "",
  departemen: "Eksakta",
  bebanJam: "24",
  status: "Aktif",
  kelasDiajar: [],
  mapelDiajar: [],
  isWaliKelas: false,
  kelasWaliId: "",
};

function getId(value: Pilihan | string | null | undefined): string {
  if (!value) return "";
  return typeof value === "string" ? value : value._id;
}

export default function GuruPage() {
  const [guru, setGuru] = useState<Guru[]>([]);
  const [kelas, setKelas] = useState<Pilihan[]>([]);
  const [mapel, setMapel] = useState<Pilihan[]>([]);

  const [stats, setStats] = useState({
    totalGuru: 0,
    guruAktif: 0,
    rataJam: 0,
    rasio: "0:0",
  });

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua Status");
  const [filterDepartemen, setFilterDepartemen] =
    useState("Semua Departemen");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(initialForm);
  const [saving, setSaving] = useState(false);

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadGuru = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/guru", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data guru.");
      }

      setGuru(result.guru || []);
      setKelas(result.kelas || []);
      setMapel(result.mapel || []);

      setStats({
        totalGuru: result.stats?.totalGuru ?? 0,
        guruAktif: result.stats?.guruAktif ?? 0,
        rataJam: result.stats?.rataJam ?? 0,
        rasio: result.stats?.rasio ?? "0:0",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGuru();
  }, [loadGuru]);

  const filteredGuru = useMemo(() => {
    return guru.filter((item) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        item.name?.toLowerCase().includes(keyword) ||
        item.nip?.toLowerCase().includes(keyword) ||
        item.email?.toLowerCase().includes(keyword);

      const matchesStatus =
        filterStatus === "Semua Status" ||
        item.status === filterStatus;

      const matchesDepartment =
        filterDepartemen === "Semua Departemen" ||
        item.departemen === filterDepartemen;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [guru, search, filterStatus, filterDepartemen]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredGuru.length / pageSize)
  );

  const visibleGuru = filteredGuru.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, filterDepartemen]);

  function openAddModal() {
    setEditingId(null);
    setForm(initialForm);
    setMessage("");
    setShowModal(true);
  }

  function openEditModal(item: Guru) {
    setEditingId(item.id || item._id || null);

    setForm({
      name: item.name || "",
      email: item.email || "",
      password: "",
      nip: item.nip === "-" ? "" : item.nip || "",
      departemen: item.departemen || "Eksakta",
      bebanJam: String(item.bebanJam ?? 24),
      status: item.status || "Aktif",

      kelasDiajar: (item.kelasDiajar || []).map((x) => getId(x)),
      mapelDiajar: (item.mapelDiajar || []).map((x) => getId(x)),

      isWaliKelas: Boolean(item.isWaliKelas),
      kelasWaliId: getId(item.kelasWaliId),
    });

    setMessage("");
    setShowModal(true);
  }

  function toggleArrayValue(
    field: "kelasDiajar" | "mapelDiajar",
    id: string
  ) {
    setForm((previous) => {
      const current = previous[field];

      const updated = current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id];

      return {
        ...previous,
        [field]: updated,
        ...(field === "kelasDiajar" &&
        previous.kelasWaliId &&
        !updated.includes(previous.kelasWaliId)
          ? { kelasWaliId: "" }
          : {}),
      };
    });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (form.kelasDiajar.length === 0) {
      setMessage("Pilih minimal satu kelas yang diajar guru.");
      return;
    }

    if (form.mapelDiajar.length === 0) {
      setMessage("Pilih minimal satu mata pelajaran.");
      return;
    }

    if (form.isWaliKelas && !form.kelasWaliId) {
      setMessage("Pilih kelas yang menjadi tanggung jawab wali kelas.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const payload = {
        ...form,
        bebanJam: Number(form.bebanJam),
        ...(editingId ? { id: editingId } : {}),
        ...(!form.isWaliKelas ? { kelasWaliId: null } : {}),
      };

      const response = await fetch("/api/admin/guru", {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan data guru.");
      }

      setShowModal(false);
      setForm(initialForm);
      setMessage(result.message || "Data guru berhasil disimpan.");

      await loadGuru();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Gagal menyimpan data."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: Guru) {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus data ${item.name}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/admin/guru?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus data guru.");
      }

      setMessage(result.message || "Data guru berhasil dihapus.");
      await loadGuru();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus data."
      );
    }
  }

  function resetFilters() {
    setSearch("");
    setFilterStatus("Semua Status");
    setFilterDepartemen("Semua Departemen");
  }

  function exportCSV() {
    const header = [
      "NIP",
      "Nama Guru",
      "Email",
      "Departemen",
      "Beban Jam",
      "Kelas Diajar",
      "Mapel Diajar",
      "Wali Kelas",
      "Status",
    ];

    const rows = filteredGuru.map((item) => [
      item.nip,
      item.name,
      item.email,
      item.departemen,
      String(item.bebanJam),
      (item.kelasDiajar || []).map((x) => x.nama).join("; "),
      (item.mapelDiajar || []).map((x) => x.nama).join("; "),
      item.isWaliKelas
        ? typeof item.kelasWaliId === "object" && item.kelasWaliId
          ? item.kelasWaliId.nama
          : "Ya"
        : "Tidak",
      item.status,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "data-guru.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="guru-page">
      <div className="guru-heading">
        <div>
          <h2>Data Guru Keseluruhan</h2>
          <p>Kelola informasi akademik dan akun guru secara sistematis.</p>
        </div>

        <div className="guru-heading-actions">
          <button
            type="button"
            className="guru-btn guru-btn-secondary"
            onClick={exportCSV}
          >
            <span>⇩</span> Export Data
          </button>

          <button
            type="button"
            className="guru-btn guru-btn-primary"
            onClick={openAddModal}
          >
            <span>＋</span> Add New Teacher
          </button>
        </div>
      </div>

      {error && <div className="guru-alert guru-alert-error">{error}</div>}
      {message && <div className="guru-alert">{message}</div>}

      <div className="guru-stats">
        <div className="guru-stat-card">
          <div className="guru-stat-label">
            <span>TOTAL GURU</span>
            <span className="guru-stat-icon green">♧</span>
          </div>
          <strong>{loading ? "..." : stats.totalGuru}</strong>
          <small>Jumlah seluruh guru</small>
        </div>

        <div className="guru-stat-card">
          <div className="guru-stat-label">
            <span>GURU AKTIF</span>
            <span className="guru-stat-icon blue">♙</span>
          </div>
          <strong>{loading ? "..." : stats.guruAktif}</strong>
          <small>Guru berstatus aktif</small>
        </div>

        <div className="guru-stat-card">
          <div className="guru-stat-label">
            <span>JAM MENGAJAR</span>
            <span className="guru-stat-icon red">◷</span>
          </div>
          <strong>{loading ? "..." : stats.rataJam}</strong>
          <small>Rata-rata jam per minggu</small>
        </div>

        <div className="guru-stat-card">
          <div className="guru-stat-label">
            <span>RASIO GURU:SISWA</span>
            <span className="guru-stat-icon green">⚖</span>
          </div>
          <strong>{loading ? "..." : stats.rasio}</strong>
          <small>Perbandingan guru dan siswa</small>
        </div>
      </div>

      <div className="guru-table-panel">
        <div className="guru-toolbar">
          <div className="guru-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Cari NIP atau Nama Guru..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
            aria-label="Filter status"
          >
            <option>Semua Status</option>
            <option>Aktif</option>
            <option>Nonaktif</option>
          </select>

          <select
            value={filterDepartemen}
            onChange={(event) => setFilterDepartemen(event.target.value)}
            aria-label="Filter departemen"
          >
            <option>Semua Departemen</option>
            <option>Eksakta</option>
            <option>Bahasa</option>
            <option>Sosial</option>
          </select>

          <button
            type="button"
            className="guru-reset"
            onClick={resetFilters}
          >
            Reset All Filters
          </button>
        </div>

        <div className="guru-table-wrap">
          <table className="guru-table">
            <thead>
              <tr>
                <th>NIP</th>
                <th>NAMA GURU</th>
                <th>DEPARTEMEN</th>
                <th>KELAS</th>
                <th>MATA PELAJARAN</th>
                <th>WALI KELAS</th>
                <th>BEBAN JAM</th>
                <th>STATUS</th>
                <th>AKSI</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="guru-empty">
                    Memuat data guru dari MongoDB...
                  </td>
                </tr>
              ) : visibleGuru.length === 0 ? (
                <tr>
                  <td colSpan={9} className="guru-empty">
                    Data guru tidak ditemukan.
                  </td>
                </tr>
              ) : (
                visibleGuru.map((item) => (
                  <tr key={item.id}>
                    <td className="guru-nip">{item.nip}</td>

                    <td>
                      <div className="guru-person">
                        <div className="guru-avatar">
                          {item.name
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>{item.name}</strong>
                          <span>{item.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="guru-department">
                        {item.departemen}
                      </span>
                    </td>

                    <td>
                      {(item.kelasDiajar || []).map((x) => (
                        <span className="guru-assignment-chip" key={x._id}>
                          {x.nama}
                        </span>
                      ))}
                    </td>

                    <td>
                      {(item.mapelDiajar || []).map((x) => (
                        <span className="guru-assignment-chip" key={x._id}>
                          {x.nama}
                        </span>
                      ))}
                    </td>

                    <td>
                      {item.isWaliKelas
                        ? typeof item.kelasWaliId === "object" &&
                          item.kelasWaliId
                          ? item.kelasWaliId.nama
                          : "Ya"
                        : "-"}
                    </td>

                    <td className="guru-hours">
                      {item.bebanJam} Jam/Minggu
                    </td>

                    <td>
                      <span
                        className={`guru-status ${item.status.toLowerCase()}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="guru-actions">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit guru"
                        >
                          ✎
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Hapus guru"
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="guru-pagination">
          <span>
            Menampilkan{" "}
            {filteredGuru.length === 0 ? 0 : (page - 1) * pageSize + 1}
            {"–"}
            {Math.min(page * pageSize, filteredGuru.length)} dari{" "}
            {filteredGuru.length} Guru
          </span>

          <div className="guru-page-buttons">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              ‹
            </button>

            <span>{page}</span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <div
          className="guru-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <form className="guru-modal" onSubmit={handleSubmit}>
            <div className="guru-modal-heading">
              <div>
                <h3>{editingId ? "Edit Data Guru" : "Tambah Guru Baru"}</h3>
                <p>Lengkapi informasi dan penugasan guru.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <label>
              Nama Lengkap
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Masukkan nama guru"
              />
            </label>

            <label>
              Email
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="nama@email.com"
              />
            </label>

            <label>
              NIP
              <input
                required
                value={form.nip}
                onChange={(event) =>
                  setForm({ ...form, nip: event.target.value })
                }
                placeholder="Masukkan NIP"
              />
            </label>

            <label>
              Password {editingId && "(kosongkan jika tidak diubah)"}
              <input
                required={!editingId}
                type="password"
                minLength={6}
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
                placeholder="Minimal 6 karakter"
              />
            </label>

            <div className="guru-form-grid">
              <label>
                Departemen
                <select
                  value={form.departemen}
                  onChange={(event) =>
                    setForm({ ...form, departemen: event.target.value })
                  }
                >
                  <option>Eksakta</option>
                  <option>Bahasa</option>
                  <option>Sosial</option>
                </select>
              </label>

              <label>
                Beban Jam/Minggu
                <input
                  type="number"
                  min="0"
                  value={form.bebanJam}
                  onChange={(event) =>
                    setForm({ ...form, bebanJam: event.target.value })
                  }
                />
              </label>
            </div>

            <label>
              Status
              <select
                value={form.status}
                onChange={(event) =>
                  setForm({ ...form, status: event.target.value })
                }
              >
                <option>Aktif</option>
                <option>Nonaktif</option>
              </select>
            </label>

            <div className="guru-assignment-section">
              <h4>Kelas yang Diajar</h4>
              <p>Pilih satu atau lebih kelas untuk guru ini.</p>

              {kelas.length === 0 ? (
                <p className="guru-assignment-empty">
                  Belum ada data kelas. Tambahkan kelas terlebih dahulu.
                </p>
              ) : (
                <div className="guru-checkbox-grid">
                  {kelas.map((item) => (
                    <label className="guru-checkbox-option" key={item._id}>
                      <input
                        type="checkbox"
                        checked={form.kelasDiajar.includes(item._id)}
                        onChange={() =>
                          toggleArrayValue("kelasDiajar", item._id)
                        }
                      />
                      <span>
                        {item.nama}
                        {item.tingkat ? ` (${item.tingkat})` : ""}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="guru-assignment-section">
              <h4>Mata Pelajaran yang Diajar</h4>
              <p>Pilih satu atau lebih mata pelajaran.</p>

              {mapel.length === 0 ? (
                <p className="guru-assignment-empty">
                  Belum ada data mata pelajaran. Tambahkan mata pelajaran
                  terlebih dahulu.
                </p>
              ) : (
                <div className="guru-checkbox-grid">
                  {mapel.map((item) => (
                    <label className="guru-checkbox-option" key={item._id}>
                      <input
                        type="checkbox"
                        checked={form.mapelDiajar.includes(item._id)}
                        onChange={() =>
                          toggleArrayValue("mapelDiajar", item._id)
                        }
                      />
                      <span>
                        {item.nama}
                        {item.kode ? ` (${item.kode})` : ""}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="guru-assignment-section">
              <h4>Penugasan Wali Kelas</h4>

              <label className="guru-walas-toggle">
                <input
                  type="checkbox"
                  checked={form.isWaliKelas}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      isWaliKelas: event.target.checked,
                      kelasWaliId: event.target.checked
                        ? form.kelasWaliId
                        : "",
                    })
                  }
                />
                <span>Jadikan guru sebagai wali kelas</span>
              </label>

              {form.isWaliKelas && (
                <label>
                  Pilih Kelas Wali
                  <select
                    required
                    value={form.kelasWaliId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        kelasWaliId: event.target.value,
                      })
                    }
                  >
                    <option value="">-- Pilih kelas wali --</option>
                    {kelas
                      .filter((item) =>
                        form.kelasDiajar.includes(item._id)
                      )
                      .map((item) => (
                        <option key={item._id} value={item._id}>
                          {item.nama}
                          {item.tingkat ? ` (${item.tingkat})` : ""}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>

            {message && (
              <p className="guru-modal-message">{message}</p>
            )}

            <div className="guru-modal-actions">
              <button
                type="button"
                className="guru-btn guru-btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="guru-btn guru-btn-primary"
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Tambah Guru"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
