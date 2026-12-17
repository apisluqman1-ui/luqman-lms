import type { ReactNode } from "react";
import "././dashboard/siswa.css";

export default function SiswaLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="siswa-layout">
      <aside className="siswa-sidebar">
        {/* Sidebar siswa */}
      </aside>

      <main className="siswa-main">
        <header className="siswa-header">
          {/* Header siswa */}
        </header>

        {children}
      </main>
    </div>
  );
}