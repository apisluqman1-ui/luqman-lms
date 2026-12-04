
"use client";

import { useEffect, useState } from "react";

type Student = {
  id: string;
  name: string;
  email: string;
  createdAt: string | null;
};

type DashboardData = {
  totalSiswa: number;
  totalGuru: number;
  totalMataPelajaran: number;
  totalTugas: number;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardData>({
    totalSiswa: 0,
    totalGuru: 0,
    totalMataPelajaran: 0,
    totalTugas: 0,
  });

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function getDashboardData() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/admin", {
          method: "GET",
          cache: "no-store",
        });

        // Baca respons sebagai teks dahulu agar error HTML terlihat jelas
        const responseText = await response.text();

        let result: any;

        try {
          result = JSON.parse(responseText);
        } catch {
          console.error("Respons API bukan JSON:", responseText);
          throw new Error(
            "API dashboard tidak mengirim JSON. Periksa route.ts."
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil data dashboard."
          );
        }

        // Menyimpan seluruh statistik dari MongoDB
        setStats({
          totalSiswa: result.stats?.totalSiswa ?? 0,
          totalGuru: result.stats?.totalGuru ?? 0,
          totalMataPelajaran:
            result.stats?.totalMataPelajaran ?? 0,
          totalTugas: result.stats?.totalTugas ?? 0,
        });

        // Menyimpan lima siswa terbaru
        setStudents(result.siswaTerbaru || []);
      } catch (err) {
        console.error("Dashboard error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data."
        );
      } finally {
        setLoading(false);
      }
    }

    getDashboardData();
  }, []);

  // Kartu statistik dashboard
  const statCards = [
    {
      title: "Total Siswa",
      value: loading
        ? "..."
        : stats.totalSiswa.toLocaleString("id-ID"),
      detail: "Data dari MongoDB",
      icon: "♙",
    },
    {
      title: "Total Guru",
      value: loading
        ? "..."
        : stats.totalGuru.toLocaleString("id-ID"),
      detail: "Data dari MongoDB",
      icon: "♧",
    },
    {
      title: "Mata Pelajaran",
      value: loading
        ? "..."
        : stats.totalMataPelajaran.toLocaleString("id-ID"),
      detail: "Data dari MongoDB",
      icon: "▤",
    },
    {
      title: "Total Tugas",
      value: loading
        ? "..."
        : stats.totalTugas.toLocaleString("id-ID"),
      detail: "Seluruh tugas di database",
      icon: "✓",
    },
  ];

  // Format tanggal pendaftaran
  const formatDate = (date: string | null) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <>
      {/* Heading Dashboard */}
      <div className="page-heading">
        <div>
          <h2>Overview Dashboard</h2>
          <p>
            Selamat datang kembali, Administrator.
            Berikut ringkasan LMS.
          </p>
        </div>

        <button className="admin-button" type="button">
          Tahun Ajaran 2026/2027
        </button>
      </div>

      {/* Pesan Error */}
      {error && (
        <div
          style={{
            padding: "14px 18px",
            marginBottom: "20px",
            borderRadius: "10px",
            background: "#fff1f0",
            color: "#c0392b",
          }}
        >
          {error}
        </div>
      )}

      {/* Statistik Dashboard */}
      <div className="stats-grid">
        {statCards.map((item) => (
          <div className="stat-card" key={item.title}>
            <div className="stat-top">
              <span>{item.title}</span>
              <span className="stat-icon">{item.icon}</span>
            </div>

            <h2>{item.value}</h2>
            <small>{item.detail}</small>
          </div>
        ))}
      </div>

      {/* Grafik dan Aktivitas */}
      <div className="admin-grid">
        <div className="admin-panel">
          <div className="panel-heading">
            <h3>Statistik Pembelajaran</h3>
            <span>Ringkasan LMS</span>
          </div>

          <div
            style={{
              minHeight: "230px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              color: "#888",
              padding: "20px",
            }}
          >
            <p>
              Data grafik belum tersedia.
              <br />
              Grafik akan ditampilkan setelah data aktivitas
              pembelajaran terhubung.
            </p>
          </div>
        </div>

        <div className="admin-panel">
          <div className="panel-heading">
            <h3>Aktivitas Terbaru</h3>
            <span>Terbaru</span>
          </div>

          <div className="activity-list">
            <div className="activity-item">
              <div className="activity-dot" />

              <div>
                <strong>Dashboard terhubung ke MongoDB</strong>
                <span>
                  Data siswa, guru, mata pelajaran, dan tugas
                  diambil dari database.
                </span>
              </div>
            </div>

            <div className="activity-item">
              <div className="activity-dot" />

              <div>
                <strong>Statistik tugas diperbarui</strong>
                <span>
                  Total tugas dihitung berdasarkan dokumen
                  yang tersimpan di MongoDB.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabel Siswa Terbaru */}
      <div className="table-panel">
        <div className="panel-heading">
          <h3>Data Siswa Terbaru</h3>
          <span>5 siswa terakhir yang terdaftar</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>NO</th>
                <th>NAMA SISWA</th>
                <th>EMAIL</th>
                <th>TANGGAL DAFTAR</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Memuat data siswa...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Belum ada data siswa di database.
                  </td>
                </tr>
              ) : (
                students.map((student, index) => (
                  <tr key={student.id}>
                    <td>
                      {String(index + 1).padStart(2, "0")}
                    </td>

                    <td>{student.name}</td>

                    <td>{student.email}</td>

                    <td>{formatDate(student.createdAt)}</td>

                    <td>
                      <span className="status">
                        Terdaftar
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
