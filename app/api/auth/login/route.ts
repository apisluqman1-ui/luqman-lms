
import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const roleRoutes: Record<string, string> = {
  admin: "/admin/dashboard",
  guru: "/guru/dashboard",
  siswa: "/siswa/dashboard",
  kepsek: "/kepsek/dashboard",
  kurikulum: "/kurikulum/dashboard",
};

function createSession(user: {
  _id: unknown;
  email: string;
  role: string;
}) {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("AUTH_SECRET belum diatur di .env.local");
  }

  const payload = {
    sub: String(user._id),
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 86400,
  };

  const encodedPayload = Buffer.from(
    JSON.stringify(payload)
  ).toString("base64url");

  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

// Tes API melalui browser menggunakan GET
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      message: "API login berhasil ditemukan.",
    },
    { status: 200 }
  );
}

// Proses login
export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Format data tidak valid.",
        },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("email" in body) ||
      !("password" in body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Email dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    // Koneksi database
    await connectDB();

    // Cari user berdasarkan email
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Email atau password salah.",
        },
        { status: 401 }
      );
    }

    if (!user.password) {
      return NextResponse.json(
        {
          success: false,
          message: "Password akun belum tersedia.",
        },
        { status: 401 }
      );
    }

    // Periksa password
    const passwordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Email atau password salah.",
        },
        { status: 401 }
      );
    }

    // Periksa status akun
    if (user.status !== "Aktif") {
      return NextResponse.json(
        {
          success: false,
          message: "Akun kamu sedang tidak aktif.",
        },
        { status: 403 }
      );
    }

    // Tentukan halaman berdasarkan role
    const redirectTo = roleRoutes[user.role];

    if (!redirectTo) {
      return NextResponse.json(
        {
          success: false,
          message: "Role akun tidak dikenali.",
        },
        { status: 403 }
      );
    }

    // Buat token sesi
    const token = createSession({
      _id: user._id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      message: "Login berhasil.",
      redirectTo,
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    // Simpan token dalam cookie HttpOnly
    response.cookies.set("lms_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });

    return response;
  } catch (error) {
    console.error("LOGIN API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan server. Periksa terminal Next.js.",
      },
      { status: 500 }
    );
  }
}
