
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const menu = [
  { label: "Dashboard", href: "/siswa/dashboard", icon: "▦" },
  { label: "Mata Pelajaran", href: "/siswa/mata-pelajaran", icon: "▤" },
  { label: "Materi", href: "/siswa/materi", icon: "▣" },
  { label: "Tugas", href: "/siswa/tugas", icon: "▧" },
  { label: "Penilaian", href: "/siswa/penilaian", icon: "★" },
  { label: "Laporan", href: "/siswa/laporan", icon: "▥" },
];

export default function SiswaSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <aside className="siswa-sidebar">
      <div className="siswa-logo">
        <div className="siswa-logo-icon">L</div>
        <div>
          <strong>Luqman LMS</strong>
          <small>Portal Akademik</small>
        </div>
      </div>

      <div className="siswa-menu-title">MENU UTAMA</div>

      <nav className="siswa-menu">
        {menu.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`siswa-menu-link ${
              pathname === item.href ? "active" : ""
            }`}
          >
            <span className="siswa-menu-icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="siswa-sidebar-bottom">
        <Link href="/siswa/bantuan" className="siswa-menu-link">
          <span className="siswa-menu-icon">ⓘ</span>
          Pusat Bantuan
        </Link>

        <button
          className="siswa-logout"
          onClick={() => {
            if (window.confirm("Yakin ingin keluar?")) {
              router.push("/login");
            }
          }}
        >
          <span>⇥</span> Logout
        </button>
      </div>
    </aside>
  );
}
