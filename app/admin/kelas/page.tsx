
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./kelas.css";

type Jurusan = {
  id: string;
  nama: string;
  kode: string;
};

type Kelas = {
  id: string;
  nama: string;
  tingkat: string;
  jurusan: Jurusan | null;
};

type FormData = {
  nama: string;
  tingkat: string;
  jurusanId: string;
};

const initialForm: FormData = {
  nama: "",
  tingkat: "X",
  jurusanId: "",
};

export default function KelasPage() {
  const [data, setData] = useState<Kelas[]>([]);
  const [jurusan, setJurusan] = useState<Jurusan[]>([]);
  const [form, setForm] = useState<FormData>(initialForm);

  const [search, setSearch] = useState("");
  const [filterTingkat, setFilterTingkat] = useState("Semua Tingkat");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [kelasResponse, jurusanResponse] = await Promise.all([
        fetch("/api/admin/kelas", { cache: "no-store" }),
        fetch("/api/admin/jurusan", { cache: "no-store" }),
      ]);

      const kelasResult = await kelasResponse.json();
      const jurusanResult = await jurusanResponse.json();

      if (!kelasResponse.ok || !kelasResult.success) {
        throw new Error(kelasResult.message || "Gagal mengambil data kelas.");
      }

      if (!jurusanResponse.ok || !jurusanResult.success) {
        throw new Error(
          jurusanResult.message || "Gagal mengambil data jurusan."
        );
      }

      setData(kelasResult.kelas || []);
      setJurusan(jurusanResult.jurusan || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memuat data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase();

    return data.filter((item) => {
      const cocokSearch =
        item.nama.toLowerCase().includes(keyword) ||
        item.tingkat.toLowerCase().includes(keyword) ||
        (item.jurusan?.nama || "").toLowerCase().includes(keyword) ||
        (item.jurusan?.kode || "").toLowerCase().includes(keyword);

      const cocokTingkat =
        filterTingkat === "Semua Tingkat" ||
        item.tingkat === filterTingkat;

      return cocokSearch && cocokTingkat;
    });
  }, [data, search, filterTingkat]);

  function bukaTambah() {
    setEditingId(null);
    setForm(initialForm);
    setMessage("");
    setError("");
    setShowModal(true);
  }

  function bukaEdit(item: Kelas) {
    setEditingId(item.id);
    setForm({
      nama: item.nama,
      tingkat: item.tingkat,
      jurusanId: item.jurusan?.id || "",
    });
    setMessage("");
    setError("");
    setShowModal(true);
  }

  async function simpanKelas(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/kelas", {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          ...(editingId ? { id: editingId } : {}),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan data kelas.");
      }

      setShowModal(false);
      setForm(initialForm);
      setEditingId(null);
      setMessage(result.message || "Data kelas berhasil disimpan.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function hapusKelas(item: Kelas) {
    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus kelas "${item.nama}"?`
    );

    if (!yakin) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/kelas", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: item.id }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus kelas.");
      }

      setMessage(result.message || "Kelas berhasil dihapus.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghapus."
      );
    }
  }

  const totalX = data.filter((item) => item.tingkat === "X").length;
  const totalXI = data.filter((item) => item.tingkat === "XI").length;
  const totalXII = data.filter((item) => item.tingkat === "XII").length;

  return (
    <div className="kelas-page">
      <div className="kelas-heading">
        <div>
          <h2>Manajemen Kelas</h2>
          <p>Kelola data kelas dan hubungkan setiap kelas dengan jurusan.</p>
        </div>

        <button
          type="button"
          className="kelas-btn kelas-btn-primary"
          onClick={bukaTambah}
        >
          <span>＋</span> Tambah Kelas
        </button>
      </div>

      {error && <div className="kelas-alert kelas-alert-error">{error}</div>}
      {message && <div className="kelas-alert">{message}</div>}

      <div className="kelas-stats">
        <div className="kelas-stat-card">
          <span className="kelas-stat-icon green">▦</span>
          <div>
            <small>TOTAL KELAS</small>
            <strong>{data.length}</strong>
            <span>Seluruh kelas terdaftar</span>
          </div>
        </div>

        <div className="kelas-stat-card">
          <span className="kelas-stat-icon blue">I</span>
          <div>
            <small>KELAS X</small>
            <strong>{totalX}</strong>
            <span>Tingkat sepuluh</span>
          </div>
        </div>

        <div className="kelas-stat-card">
          <span className="kelas-stat-icon purple">II</span>
          <div>
            <small>KELAS XI</small>
            <strong>{totalXI}</strong>
            <span>Tingkat sebelas</span>
          </div>
        </div>

        <div className="kelas-stat-card">
          <span className="kelas-stat-icon orange">III</span>
          <div>
            <small>KELAS XII</small>
            <strong>{totalXII}</strong>
            <span>Tingkat dua belas</span>
          </div>
        </div>
      </div>

      <div className="kelas-table-panel">
        <div className="kelas-panel-heading">
          <div>
            <h3>Daftar Kelas</h3>
            <p>Informasi kelas yang tersimpan di database.</p>
          </div>

          <span className="kelas-count">{filteredData.length} Kelas</span>
        </div>

        <div className="kelas-toolbar">
          <div className="kelas-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Cari nama kelas atau jurusan..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={filterTingkat}
            onChange={(event) => setFilterTingkat(event.target.value)}
            aria-label="Filter tingkat kelas"
          >
            <option>Semua Tingkat</option>
            <option value="X">Kelas X</option>
            <option value="XI">Kelas XI</option>
            <option value="XII">Kelas XII</option>
          </select>

          <button
            type="button"
            className="kelas-reset"
            onClick={() => {
              setSearch("");
              setFilterTingkat("Semua Tingkat");
            }}
          >
            Reset Filter
          </button>
        </div>

        <div className="kelas-table-wrap">
          <table className="kelas-table">
            <thead>
              <tr>
                <th>NO</th>
                <th>NAMA KELAS</th>
                <th>TINGKAT</th>
                <th>JURUSAN</th>
                <th>KODE JURUSAN</th>
                <th>AKSI</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="kelas-empty">
                    Memuat data kelas dari MongoDB...
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="kelas-empty">
                    Belum ada data kelas yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredData.map((item, index) => (
                  <tr key={item.id}>
                    <td className="kelas-number">
                      {String(index + 1).padStart(2, "0")}
                    </td>

                    <td>
                      <div className="kelas-name">
                        <span className="kelas-name-icon">▦</span>
                        <strong>{item.nama}</strong>
                      </div>
                    </td>

                    <td>
                      <span className={`kelas-level level-${item.tingkat}`}>
                        {item.tingkat}
                      </span>
                    </td>

                    <td>{item.jurusan?.nama || "-"}</td>

                    <td>
                      <span className="kelas-code">
                        {item.jurusan?.kode || "-"}
                      </span>
                    </td>

                    <td>
                      <div className="kelas-actions">
                        <button
                          type="button"
                          className="kelas-edit-btn"
                          onClick={() => bukaEdit(item)}
                          title="Edit kelas"
                          aria-label={`Edit ${item.nama}`}
                        >
                          ✎
                        </button>

                        <button
                          type="button"
                          className="kelas-delete-btn"
                          onClick={() => hapusKelas(item)}
                          title="Hapus kelas"
                          aria-label={`Hapus ${item.nama}`}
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

        <div className="kelas-table-footer">
          <span>
            Menampilkan {filteredData.length} dari {data.length} kelas
          </span>
          <span>Data tersimpan di MongoDB</span>
        </div>
      </div>

      {showModal && (
        <div
          className="kelas-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <form className="kelas-modal" onSubmit={simpanKelas}>
            <div className="kelas-modal-heading">
              <div>
                <h3>{editingId ? "Edit Data Kelas" : "Tambah Kelas Baru"}</h3>
                <p>
                  {editingId
                    ? "Perbarui informasi kelas."
                    : "Masukkan informasi kelas yang akan didaftarkan."}
                </p>
              </div>

              <button
                type="button"
                className="kelas-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <label>
              Nama Kelas
              <input
                type="text"
                placeholder="Contoh: X PPLG 1"
                value={form.nama}
                onChange={(event) =>
                  setForm({ ...form, nama: event.target.value })
                }
                required
              />
            </label>

            <label>
              Tingkat Kelas
              <select
                value={form.tingkat}
                onChange={(event) =>
                  setForm({ ...form, tingkat: event.target.value })
                }
                required
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </label>

            <label>
              Jurusan
              <select
                value={form.jurusanId}
                onChange={(event) =>
                  setForm({ ...form, jurusanId: event.target.value })
                }
                required
              >
                <option value="">Pilih Jurusan</option>
                {jurusan.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.kode} - {item.nama}
                  </option>
                ))}
              </select>
            </label>

            {jurusan.length === 0 && (
              <p className="kelas-form-hint">
                Belum ada jurusan. Tambahkan jurusan terlebih dahulu.
              </p>
            )}

            <div className="kelas-modal-actions">
              <button
                type="button"
                className="kelas-btn kelas-btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="kelas-btn kelas-btn-primary"
                disabled={saving || jurusan.length === 0}
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Simpan Kelas"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
