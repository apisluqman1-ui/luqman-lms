
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Email dan password wajib diisi!");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      // Baca respons sebagai teks terlebih dahulu
      const responseText = await response.text();

      console.log("STATUS API:", response.status);
      console.log(
        "CONTENT TYPE:",
        response.headers.get("content-type")
      );
      console.log("ISI RESPONS API:", responseText);

      // Ubah teks menjadi JSON
      let result: {
        success?: boolean;
        message?: string;
        redirectTo?: string;
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        setError(
          `Server mengirim respons bukan JSON (HTTP ${response.status}). Periksa lokasi route.ts dan terminal.`
        );
        return;
      }

      // Periksa hasil login
      if (!response.ok || !result.success) {
        setError(result.message || "Login gagal.");
        return;
      }

      // Periksa alamat tujuan
      if (!result.redirectTo) {
        setError("Halaman tujuan berdasarkan role tidak ditemukan.");
        return;
      }

      // Pindah ke dashboard berdasarkan role
      router.replace(result.redirectTo);
      router.refresh();
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-container">
        <div className="login-left">
          <div className="login-brand">
            <div className="login-logo">L</div>
            <span>LMS SEKOLAH</span>
          </div>

          <div className="login-heading">
            <p className="login-label">
              SELAMAT DATANG KEMBALI
            </p>

            <h1>Masuk ke Akun Anda</h1>

            <p>
              Silakan masuk untuk mengakses sistem pembelajaran
              dan mengelola aktivitas sekolah.
            </p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="login-form-group">
              <label htmlFor="email">Email</label>

              <input
                id="email"
                type="email"
                placeholder="Masukkan email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>

            <div className="login-form-group">
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading
                ? "Memeriksa akun..."
                : "Masuk Sekarang"}
            </button>
          </form>

          <p className="login-footer">
            © 2026 LMS Sekolah. All rights reserved.
          </p>
        </div>

        <div className="login-right">
          <div className="login-right-content">
            <span>LEARNING MANAGEMENT SYSTEM</span>

            <h2>
              Belajar Lebih Mudah, Kelola Lebih Cepat.
            </h2>

            <p>
              Satu platform untuk mendukung kegiatan belajar
              mengajar dan pengelolaan sekolah.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
