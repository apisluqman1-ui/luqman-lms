
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "./mata-pelajaran.css";

type MataPelajaran = {
  id: string;
  nama: string;
  kode: string;
  tingkat: string[];
};

const LEVELS = ["X", "XI", "XII"];

export default function MataPelajaranPage() {
  const [data, setData] = useState<MataPelajaran[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("Semua");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [nama, setNama] = useState("");
  const [kode, setKode] = useState("");
  const [tingkat, setTingkat] = useState<string[]>([]);

  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/mata-pelajaran", {
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data mata pelajaran.");
      }

      setData(result.mataPelajaran || []);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setNama("");
    setKode("");
    setTingkat([]);
    setEditingId(null);
    setShowForm(false);
  };

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase();

    return data.filter((item) => {
      const matchesSearch =
        item.nama.toLowerCase().includes(keyword) ||
        item.kode.toLowerCase().includes(keyword);

      const matchesTab =
        activeTab === "Semua" || (item.tingkat || []).includes(activeTab);

      return matchesSearch && matchesTab;
    });
  }, [data, search, activeTab]);

  const totalLevel = useMemo(() => {
    return LEVELS.map((level) => ({
      level,
      total: data.filter((item) => (item.tingkat || []).includes(level)).length,
    }));
  }, [data]);

  const handleLevelChange = (level: string) => {
    setTingkat((current) =>
      current.includes(level)
        ? current.filter((item) => item !== level)
        : [...current, level].sort(
            (a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b)
          )
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!nama.trim() || !kode.trim() || tingkat.length === 0) {
      alert("Nama, kode, dan tingkat kelas wajib diisi.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/admin/mata-pelajaran", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          nama: nama.trim(),
          kode: kode.trim().toUpperCase(),
          tingkat,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan data.");
      }

      resetForm();
      await loadData();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: MataPelajaran) => {
    setEditingId(item.id);
    setNama(item.nama);
    setKode(item.kode);
    setTingkat(item.tingkat || []);
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Yakin ingin menghapus mata pelajaran ini?")) return;

    try {
      const response = await fetch("/api/admin/mata-pelajaran", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus data.");
      }

      await loadData();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Terjadi kesalahan saat menghapus."
      );
    }
  };

  return (
    <main className="mapel-page">
      <header className="mapel-topbar">
        <div className="mapel-searchbox">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Cari Mata Pelajaran atau Kode..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="mapel-topbar-right">
          <button type="button" aria-label="Notifikasi">♧</button>
          <button type="button" aria-label="Pengaturan">⚙</button>
          <div className="mapel-admin-profile">
            <div className="mapel-avatar">A</div>
            <div>
              <strong>Admin Utama</strong>
              <small>School Manager</small>
            </div>
          </div>
        </div>
      </header>

      <section className="mapel-main">
        <div className="mapel-title-row">
          <div>
            <h1>Manajemen Mata Pelajaran</h1>
            <p>
              Kelola kurikulum, kode mata pelajaran, dan data mata pelajaran
              untuk seluruh jenjang pendidikan.
            </p>
          </div>

          <button
            className="mapel-add-button"
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <span>⊕</span>
            Tambah Mata Pelajaran
          </button>
        </div>

        <div className="mapel-stat-grid">
          <article className="mapel-stat-card">
            <span className="mapel-stat-label">TOTAL SUBJEK</span>
            <div className="mapel-stat-value green">{data.length}</div>
            <small>Mata pelajaran terdaftar</small>
          </article>

          <article className="mapel-stat-card">
            <span className="mapel-stat-label">JENJANG KELAS</span>
            <div className="mapel-stat-value blue">
              {totalLevel.filter((item) => item.total > 0).length}
            </div>
            <small>Dari 3 tingkat kelas</small>
          </article>

          <article className="mapel-stat-card">
            <span className="mapel-stat-label">CAKUPAN KELAS</span>
            <div className="mapel-stat-value white">
              {totalLevel.reduce((sum, item) => sum + item.total, 0)}
            </div>
            <small>Penempatan mata pelajaran</small>
          </article>

          <article className="mapel-stat-card">
            <span className="mapel-stat-label">STATUS DATA</span>
            <div className="mapel-stat-value coral">
              {loading ? "..." : "Aktif"}
            </div>
            <small>{loading ? "Memuat database" : "Database terhubung"}</small>
          </article>
        </div>

        {showForm && (
          <section className="mapel-form-card">
            <div className="mapel-form-heading">
              <div>
                <h2>{editingId ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran"}</h2>
                <p>Lengkapi informasi mata pelajaran berikut.</p>
              </div>
              <button type="button" onClick={resetForm} className="mapel-close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mapel-form">
              <label>
                Nama Mata Pelajaran
                <input
                  value={nama}
                  onChange={(event) => setNama(event.target.value)}
                  placeholder="Contoh: Matematika"
                />
              </label>

              <label>
                Kode Mata Pelajaran
                <input
                  value={kode}
                  onChange={(event) => setKode(event.target.value)}
                  placeholder="Contoh: MTK"
                />
              </label>

              <div className="mapel-level-field">
                <span>Tingkat Kelas</span>
                <div className="mapel-level-options">
                  {LEVELS.map((level) => (
                    <label key={level}>
                      <input
                        type="checkbox"
                        checked={tingkat.includes(level)}
                        onChange={() => handleLevelChange(level)}
                      />
                      Kelas {level}
                    </label>
                  ))}
                </div>
              </div>

              <div className="mapel-form-buttons">
                <button type="submit" disabled={saving} className="mapel-save">
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Mata Pelajaran"}
                </button>
                <button type="button" onClick={resetForm} className="mapel-cancel">
                  Batal
                </button>
              </div>
            </form>
          </section>
        )}

        <nav className="mapel-tabs">
          {["Semua", "X", "XI", "XII"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "Semua" ? "Semua" : `Kelas ${tab}`}
            </button>
          ))}
        </nav>

        <section className="mapel-table-card">
          <div className="mapel-table-scroll">
            <table className="mapel-table">
              <thead>
                <tr>
                  <th>KODE &amp; MATA PELAJARAN</th>
                  <th>TINGKAT</th>
                  <th>CAKUPAN KELAS</th>
                  <th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="mapel-table-empty">Memuat data dari database...</td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="mapel-table-empty">
                      Belum ada data mata pelajaran.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="mapel-subject-cell">
                          <span className="mapel-code-icon">
                            {item.kode.slice(0, 3)}
                          </span>
                          <div>
                            <strong>{item.nama}</strong>
                            <small>{item.kode}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mapel-category">
                          {(item.tingkat || []).length > 1 ? "Umum" : "Khusus"}
                        </span>
                      </td>
                      <td>
                        <div className="mapel-level-badges">
                          {(item.tingkat || []).map((level) => (
                            <span key={level}>{level}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="mapel-row-actions">
                          <button
                            type="button"
                            title="Edit"
                            className="mapel-edit"
                            onClick={() => handleEdit(item)}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Hapus"
                            className="mapel-delete"
                            onClick={() => handleDelete(item.id)}
                          >
                            ▣
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mapel-table-footer">
            <span>
              Menampilkan {filteredData.length} dari {data.length} mata pelajaran
            </span>
            <button type="button" onClick={loadData} className="mapel-refresh">
              ↻ Muat ulang
            </button>
          </div>
        </section>

        <section className="mapel-bottom">
          <div className="mapel-curriculum">
            <h3>Manajemen Kategori Kurikulum</h3>
            <div className="mapel-curriculum-grid">
              <article>
                <div className="mapel-curriculum-icon">▣</div>
                <div>
                  <strong>Struktur K-2013</strong>
                  <small>{data.length} Mata Pelajaran</small>
                </div>
                <span>→</span>
              </article>

              <article>
                <div className="mapel-curriculum-icon blue-bg">✿</div>
                <div>
                  <strong>Kurikulum Merdeka</strong>
                  <small>{data.length} Mata Pelajaran</small>
                </div>
                <span>→</span>
              </article>
            </div>
          </div>

          <aside className="mapel-audit">
            <h3>Audit Kode Master</h3>
            <p>
              Pastikan setiap kode mata pelajaran memiliki identitas yang unik
              dan konsisten.
            </p>
            <button
              type="button"
              onClick={() => {
                const codes = data.map((item) => item.kode.toUpperCase());
                const duplicates = codes.filter(
                  (code, index) => codes.indexOf(code) !== index
                );

                alert(
                  duplicates.length
                    ? `Kode duplikat ditemukan: ${[...new Set(duplicates)].join(", ")}`
                    : "Validasi selesai. Tidak ditemukan kode duplikat."
                );
              }}
            >
              Mulai Validasi
            </button>
          </aside>
        </section>
      </section>
    </main>
  );
}
