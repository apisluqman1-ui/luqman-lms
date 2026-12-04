import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminLogin } from "@/lib/auth-admin";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Periksa login Admin
    const admin = await getAdminLogin();

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi Admin tidak ditemukan. Silakan login kembali.",
        },
        { status: 401 }
      );
    }

    await connectDB();

    // Ambil semua akun siswa
    const daftarSiswa = await User.find({
      role: "siswa",
    })
      .select(
        "name email kelas kelasId jurusanId jenisKelamin status createdAt"
      )
      .sort({ name: 1 })
      .lean();

    const siswa = daftarSiswa.map((item: any) => ({
      _id: String(item._id),
      nama: item.name || "-",
      email: item.email || "-",
      kelas: item.kelas || "-",
      kelasId: String(item.kelasId || ""),
      tingkat: "-",
      jurusan: "-",
      jenisKelamin: item.jenisKelamin || "-",
      status: item.status || "Aktif",
      tanggalDaftar: item.createdAt
        ? new Date(item.createdAt).toISOString()
        : null,
    }));

    const stats = {
      total: siswa.length,
      aktif: siswa.filter(
        (item) => item.status.toLowerCase() === "aktif"
      ).length,
      nonaktif: siswa.filter(
        (item) => item.status.toLowerCase() === "nonaktif"
      ).length,
    };

    return NextResponse.json({
      success: true,
      message: "Data siswa berhasil diambil.",
      siswa,
      kelas: [],
      stats,
    });
  } catch (error) {
    console.error("GET DATA SISWA ADMIN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat mengambil data siswa.",
      },
      { status: 500 }
    );
  }
}