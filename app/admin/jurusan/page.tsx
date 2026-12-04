
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./jurusan.css";

type Jurusan = {
  id: string;
  nama: string;
  kode: string;
  deskripsi: string;
};

type FormJurusan = {
  nama: string;
  kode: string;
  deskripsi: string;
};

const formAwal: FormJurusan = {
  nama: "",
  kode: "",
  deskripsi: "",
};

export default function JurusanPage() {
  const [data, setData] = useState<Jurusan[]>([]);
  const [form, setForm] = useState<FormJurusan>(formAwal);
  const [search, setSearch] = useState("");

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

      const response = await fetch("/api/admin/jurusan", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data jurusan.");
      }

      setData(result.jurusan || []);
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

    return data.filter(
      (item) =>
        item.nama.toLowerCase().includes(keyword) ||
        item.kode.toLowerCase().includes(keyword) ||
        (item.deskripsi || "").toLowerCase().includes(keyword)
    );
  }, [data, search]);

  function bukaTambah() {
    setEditingId(null);
    setForm(formAwal);
    setError("");
    setMessage("");
    setShowModal(true);
  }

  function bukaEdit(item: Jurusan) {
    setEditingId(item.id);
    setForm({
      nama: item.nama,
      kode: item.kode,
      deskripsi: item.deskripsi || "",
    });
    setError("");
    setMessage("");
    setShowModal(true);
  }

  async function simpanJurusan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/jurusan", {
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
        throw new Error(result.message || "Gagal menyimpan jurusan.");
      }

      setShowModal(false);
      setForm(formAwal);
      setEditingId(null);
      setMessage(result.message || "Data jurusan berhasil disimpan.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function hapusJurusan(item: Jurusan) {
    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus jurusan "${item.nama}"?`
    );

    if (!yakin) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/jurusan", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: item.id }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus jurusan.");
      }

      setMessage(result.message || "Jurusan berhasil dihapus.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghapus."
      );
    }
  }

  return (
    <div className="jurusan-page">
      <div className="jurusan-heading">
        <div>
          <h2>Data Jurusan Keseluruhan</h2>
          <p>
            Kelola program keahlian dan informasi jurusan secara sistematis.
          </p>
        </div>

        <button
          type="button"
          className="jurusan-btn jurusan-btn-primary"
          onClick={bukaTambah}
        >
          <span>＋</span> Tambah Jurusan
        </button>
      </div>

      {error && (
        <div className="jurusan-alert jurusan-alert-error">{error}</div>
      )}

      {message && <div className="jurusan-alert">{message}</div>}

      <div className="jurusan-stats">
        <div className="jurusan-stat-card">
          <div className="jurusan-stat-icon green">▤</div>
          <div>
            <small>TOTAL JURUSAN</small>
            <strong>{data.length}</strong>
            <span>Program keahlian terdaftar</span>
          </div>
        </div>

        <div className="jurusan-stat-card">
          <div className="jurusan-stat-icon blue">✓</div>
          <div>
            <small>STATUS DATA</small>
            <strong>{loading ? "..." : "Aktif"}</strong>
            <span>Terhubung dengan database</span>
          </div>
        </div>

        <div className="jurusan-stat-card">
          <div className="jurusan-stat-icon purple">⌕</div>
          <div>
            <small>HASIL PENCARIAN</small>
            <strong>{filteredData.length}</strong>
            <span>Jurusan ditemukan</span>
          </div>
        </div>
      </div>

      <div className="jurusan-table-panel">
        <div className="jurusan-panel-heading">
          <div>
            <h3>Daftar Jurusan</h3>
            <p>Informasi program keahlian yang tersimpan di database.</p>
          </div>

          <span className="jurusan-count">{data.length} Jurusan</span>
        </div>

        <div className="jurusan-toolbar">
          <div className="jurusan-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Cari kode, nama, atau deskripsi jurusan..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            type="button"
            className="jurusan-reset"
            onClick={() => setSearch("")}
          >
            Reset Pencarian
          </button>
        </div>

        <div className="jurusan-table-wrap">
          <table className="jurusan-table">
            <thead>
              <tr>
                <th>NO</th>
                <th>KODE</th>
                <th>NAMA JURUSAN</th>
                <th>DESKRIPSI</th>
                <th>AKSI</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="jurusan-empty">
                    Memuat data jurusan dari MongoDB...
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="jurusan-empty">
                    {search
                      ? "Jurusan yang dicari tidak ditemukan."
                      : "Belum ada data jurusan."}
                  </td>
                </tr>
              ) : (
                filteredData.map((item, index) => (
                  <tr key={item.id}>
                    <td className="jurusan-number">
                      {String(index + 1).padStart(2, "0")}
                    </td>

                    <td>
                      <span className="jurusan-code">{item.kode}</span>
                    </td>

                    <td>
                      <div className="jurusan-name">
                        <span className="jurusan-name-icon">▤</span>
                        <strong>{item.nama}</strong>
                      </div>
                    </td>

                    <td className="jurusan-description">
                      {item.deskripsi || "-"}
                    </td>

                    <td>
                      <div className="jurusan-actions">
                        <button
                          type="button"
                          className="jurusan-edit-btn"
                          onClick={() => bukaEdit(item)}
                          title="Edit jurusan"
                          aria-label={`Edit ${item.nama}`}
                        >
                          ✎
                        </button>

                        <button
                          type="button"
                          className="jurusan-delete-btn"
                          onClick={() => hapusJurusan(item)}
                          title="Hapus jurusan"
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

        <div className="jurusan-table-footer">
          <span>
            Menampilkan {filteredData.length} dari {data.length} jurusan
          </span>
          <span>Data tersimpan di MongoDB</span>
        </div>
      </div>

      {showModal && (
        <div
          className="jurusan-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <form className="jurusan-modal" onSubmit={simpanJurusan}>
            <div className="jurusan-modal-heading">
              <div>
                <h3>{editingId ? "Edit Data Jurusan" : "Tambah Jurusan Baru"}</h3>
                <p>
                  {editingId
                    ? "Perbarui informasi program keahlian."
                    : "Masukkan informasi program keahlian baru."}
                </p>
              </div>

              <button
                type="button"
                className="jurusan-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <label>
              Nama Jurusan
              <input
                type="text"
                placeholder="Contoh: Pengembangan Perangkat Lunak dan Gim"
                value={form.nama}
                onChange={(event) =>
                  setForm({ ...form, nama: event.target.value })
                }
                required
              />
            </label>

            <label>
              Kode Jurusan
              <input
                type="text"
                placeholder="Contoh: PPLG"
                value={form.kode}
                onChange={(event) =>
                  setForm({
                    ...form,
                    kode: event.target.value.toUpperCase(),
                  })
                }
                required
              />
            </label>

            <label>
              Deskripsi Jurusan
              <textarea
                placeholder="Tuliskan deskripsi jurusan (opsional)"
                rows={4}
                value={form.deskripsi}
                onChange={(event) =>
                  setForm({ ...form, deskripsi: event.target.value })
                }
              />
            </label>

            <div className="jurusan-modal-actions">
              <button
                type="button"
                className="jurusan-btn jurusan-btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="jurusan-btn jurusan-btn-primary"
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Simpan Jurusan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
