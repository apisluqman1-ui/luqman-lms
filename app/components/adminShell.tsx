
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const menus = [
  { name: "Dashboard", path: "/admin/dashboard", icon: "▦" },
  { name: "Data Siswa", path: "/admin/siswa", icon: "♙" },
  { name: "Data Guru", path: "/admin/guru", icon: "♧" },
  { name: "Manajemen Kelas", path: "/admin/kelas", icon: "▤" },
  { name: "Manajemen Jurusan", path: "/admin/jurusan", icon: "▣" },
  { name: "Mata Pelajaran", path: "/admin/mata-pelajaran", icon: "▤" },
  { name: "Manajemen Materi", path: "/admin/materi", icon: "▣" },
  { name: "Monitoring Tugas", path: "/admin/tugas", icon: "✓" },
  { name: "Manajemen Penilaian", path: "/admin/penilaian", icon: "▧" },
  { name: "Pusat Laporan", path: "/admin/laporan", icon: "▥" },
];

const titles: Record<string, string> = {
  "/admin/dashboard": "Dashboard Admin",
  "/admin/siswa": "Manajemen Data Siswa",
  "/admin/guru": "Manajemen Data Guru",
  "/admin/kelas": "Manajemen Kelas",
  "/admin/jurusan": "Manajemen Jurusan",
  "/admin/mata-pelajaran": "Master Mata Pelajaran",
  "/admin/materi": "Manajemen Materi",
  "/admin/tugas": "Monitoring Tugas",
  "/admin/penilaian": "Manajemen Penilaian",
  "/admin/laporan": "Pusat Laporan",
};

export default function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const title = titles[pathname] || "Admin LMS";

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="brand-logo">L</div>
          <div>
            <h2>LUQMAN LMS</h2>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>

        <nav className="sidebar-nav">
          {menus.map((menu) => (
            <Link
              key={menu.path}
              href={menu.path}
              className={`sidebar-link ${
                pathname === menu.path ? "active" : ""
              }`}
            >
              <span className="menu-icon">{menu.icon}</span>
              <span>{menu.name}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-user">
            <div className="user-avatar">AD</div>
            <div>
              <strong>Administrator</strong>
              <span>Super Admin</span>
            </div>
          </div>

          <Link href="/login" className="logout-link">
            ↪ Keluar
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="breadcrumb">LMS / Administration</div>
            <h1>{title}</h1>
          </div>

          <div className="topbar-right">
            <button className="icon-button" aria-label="Notifikasi">
              ♧
            </button>

            <div className="topbar-profile">
              <div className="user-avatar">AD</div>
              <div>
                <strong>Administrator</strong>
                <span>Super Admin</span>
              </div>
            </div>
          </div>
        </header>

        <section className="admin-content">{children}</section>

        <footer className="admin-footer">
          © 2026 Luqman LMS · Learning Management System
        </footer>
      </main>
    </div>
  );
}
