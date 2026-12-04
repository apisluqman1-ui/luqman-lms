
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./materi.css";

type MateriItem = {
  id: string;
  title: string;
  fileName: string;
  category: string;
  subject: string;
  className: string;
  type: string;
  sizeMB: number;
  fileUrl: string;
  uploadedBy: string;
  createdAt: string;
};

type Stats = {
  totalMateri: number;
  totalSizeMB: number;
  typeDistribution: {
    PDF: number;
    Video: number;
    Interaktif: number;
    Lainnya: number;
  };
};

const initialForm = {
  title: "",
  fileName: "",
  category: "",
  subject: "",
  className: "",
  type: "PDF",
  sizeMB: "",
  fileUrl: "",
};

export default function MateriPage() {
  const [materi, setMateri] = useState<MateriItem[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalMateri: 0,
    totalSizeMB: 0,
    typeDistribution: { PDF: 0, Video: 0, Interaktif: 0, Lainnya: 0 },
  });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [sort, setSort] = useState("terbaru");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadMateri = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/materi");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal mengambil materi");
      }

      setMateri(data.materi || []);
      setStats(data.stats);
    } catch (error) {
      console.error(error);
      setMessage("Gagal memuat materi. Periksa koneksi database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMateri();
  }, [loadMateri]);

  const filteredMateri = useMemo(() => {
    let result = materi.filter((item) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(keyword) ||
        item.fileName.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword);

      const matchesFilter =
        filter === "Semua" || item.type === filter;

      return matchesSearch && matchesFilter;
    });

    result = [...result].sort((a, b) => {
      if (sort === "nama") return a.title.localeCompare(b.title);
      if (sort === "ukuran") return b.sizeMB - a.sizeMB;
      return (
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
      );
    });

    return result;
  }, [materi, search, filter, sort]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/materi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          sizeMB: Number(form.sizeMB) || 0,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal menyimpan materi");
      }

      setForm(initialForm);
      setShowModal(false);
      setMessage("Materi berhasil ditambahkan.");
      await loadMateri();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  };

  const formatSize = (size: number) =>
    size >= 1024
      ? `${(size / 1024).toFixed(2)} GB`
      : `${size.toFixed(1)} MB`;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const flags = 0;
  const storageLimit = 2048;
  const storagePercent = Math.min(
    (stats.totalSizeMB / storageLimit) * 100,
    100
  );

  return (
    <main className="materi-page">
      <header className="materi-heading">
        <div>
          <h1>Material Management</h1>
          <p>System-wide learning repository and audit controls.</p>
        </div>

        <div className="materi-heading-actions">
          <label className="materi-search">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search materials..."
            />
          </label>

          <button
            className="materi-upload-btn"
            onClick={() => setShowModal(true)}
          >
            ↥ Upload Material
          </button>
        </div>
      </header>

      {message && (
        <div className="materi-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <section className="materi-overview">
        <div className="materi-panel storage-panel">
          <span className="panel-eyebrow">CLOUD STORAGE</span>
          <div className="storage-value">
            <strong>{formatSize(stats.totalSizeMB)}</strong>
            <span> / 2 GB</span>
          </div>
          <div className="storage-progress">
            <span style={{ width: `${storagePercent}%` }} />
          </div>
          <small>{storagePercent.toFixed(1)}% of total capacity used</small>
          <span className="storage-cloud">☁</span>
        </div>

        <div className="materi-panel distribution-panel">
          <span className="panel-eyebrow">MATERIAL TYPE DISTRIBUTION</span>
          <div className="distribution-bars">
            {(
              [
                ["PDF", stats.typeDistribution.PDF],
                ["Video", stats.typeDistribution.Video],
                ["Interaktif", stats.typeDistribution.Interaktif],
                ["Lainnya", stats.typeDistribution.Lainnya],
              ] as [string, number][]
            ).map(([name, value]) => (
              <div className="distribution-item" key={name}>
                <div className="distribution-track">
                  <span
                    style={{
                      height: `${
                        stats.totalMateri
                          ? Math.max((value / stats.totalMateri) * 100, value ? 8 : 0)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <strong>{value}</strong>
                <small>{name}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="materi-panel flags-panel">
          <span className="panel-eyebrow">ACTION REQUIRED</span>
          <strong className="flag-count">⚑ {flags} Flags</strong>
          <p>
            Materials flagged for potential policy violations or copyright
            issues.
          </p>
          <span className="review-flags">No pending flags</span>
        </div>
      </section>

      <div className="materi-toolbar">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filter tipe materi"
        >
          <option value="Semua">☷ Semua tipe</option>
          <option value="PDF">PDF</option>
          <option value="Video">Video</option>
          <option value="Interaktif">Interaktif</option>
          <option value="Lainnya">Lainnya</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Urutkan materi"
        >
          <option value="terbaru">↕ Terbaru</option>
          <option value="nama">Nama A-Z</option>
          <option value="ukuran">Ukuran terbesar</option>
        </select>
      </div>

      <section className="materi-content-grid">
        <div className="materi-table-panel">
          <div className="materi-table-scroll">
            <table className="materi-table">
              <thead>
                <tr>
                  <th className="check-column">□</th>
                  <th>NAME &amp; TYPE</th>
                  <th>CATEGORY</th>
                  <th>SIZE</th>
                  <th>UPLOADED</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="materi-empty">
                      Memuat data materi...
                    </td>
                  </tr>
                ) : filteredMateri.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="materi-empty">
                      Belum ada materi yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filteredMateri.map((item) => (
                    <tr key={item.id}>
                      <td className="check-column">□</td>
                      <td>
                        <div className="materi-file-cell">
                          <span className={`file-type-icon ${item.type.toLowerCase()}`}>
                            {item.type === "PDF"
                              ? "▤"
                              : item.type === "Video"
                              ? "▶"
                              : "▧"}
                          </span>
                          <div>
                            <strong>{item.fileName}</strong>
                            <small>
                              {item.title} · {formatDate(item.createdAt)}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="materi-category">
                          {item.category}
                        </span>
                      </td>
                      <td>{formatSize(item.sizeMB)}</td>
                      <td>{formatDate(item.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <footer className="materi-table-footer">
            <span>
              Showing {filteredMateri.length} of {materi.length} materials
            </span>
            <span>Page 1</span>
          </footer>
        </div>

        <aside className="audit-panel">
          <div className="audit-heading">
            <h3>Audit Logs</h3>
            <span>Live View</span>
          </div>

          {materi.slice(0, 5).map((item) => (
            <div className="audit-item" key={item.id}>
              <span className="audit-dot">↥</span>
              <div>
                <strong>Admin uploaded</strong>
                <p>“{item.fileName}”</p>
                <small>{formatDate(item.createdAt)} · {item.uploadedBy}</small>
              </div>
            </div>
          ))}

          {materi.length === 0 && (
            <p className="audit-empty">
              Belum ada aktivitas upload materi.
            </p>
          )}

          <div className="security-context">
            <strong>♢ Security Context</strong>
            <p>
              Material records are stored in the LMS database and can be
              reviewed by administrators.
            </p>
          </div>
        </aside>
      </section>

      {showModal && (
        <div className="materi-modal-backdrop">
          <form className="materi-modal" onSubmit={handleSubmit}>
            <div className="materi-modal-heading">
              <div>
                <h2>Upload Material</h2>
                <p>Tambahkan materi pembelajaran baru.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>

            <label>
              Judul materi
              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Contoh: Pemrograman Web Dasar"
              />
            </label>

            <label>
              Nama file
              <input
                required
                value={form.fileName}
                onChange={(e) =>
                  setForm({ ...form, fileName: e.target.value })
                }
                placeholder="Contoh: materi_html.pdf"
              />
            </label>

            <div className="modal-form-row">
              <label>
                Kategori
                <input
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  placeholder="Contoh: Informatika"
                />
              </label>

              <label>
                Tipe file
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  <option>PDF</option>
                  <option>Video</option>
                  <option>Interaktif</option>
                  <option>Lainnya</option>
                </select>
              </label>
            </div>

            <div className="modal-form-row">
              <label>
                Mata pelajaran
                <input
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  placeholder="Pemrograman Web"
                />
              </label>

              <label>
                Kelas
                <input
                  value={form.className}
                  onChange={(e) =>
                    setForm({ ...form, className: e.target.value })
                  }
                  placeholder="XI PPLG"
                />
              </label>
            </div>

            <div className="modal-form-row">
              <label>
                Ukuran (MB)
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.sizeMB}
                  onChange={(e) =>
                    setForm({ ...form, sizeMB: e.target.value })
                  }
                  placeholder="4.2"
                />
              </label>

              <label>
                Tautan file
                <input
                  type="url"
                  value={form.fileUrl}
                  onChange={(e) =>
                    setForm({ ...form, fileUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </label>
            </div>

            <div className="materi-modal-actions">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                className="materi-upload-btn"
                disabled={saving}
              >
                {saving ? "Menyimpan..." : "Simpan Materi"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
