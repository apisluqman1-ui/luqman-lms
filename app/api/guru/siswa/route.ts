
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getGuruLogin } from "@/lib/auth-guru";

import User from "@/models/User";
import Kelas from "@/models/Kelas";
import Jurusan from "@/models/Jurusan";

export async function GET() {
  try {
    // 1. Periksa login guru
    const guru = await getGuruLogin();

    if (!guru) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi guru tidak ditemukan. Silakan login kembali.",
        },
        { status: 401 }
      );
    }

    // 2. Hubungkan MongoDB
    await connectDB();

    // 3. Ambil ID kelas yang diajar guru
    const kelasIds = (guru.kelasDiajar || []).map((item: any) =>
      String(item?._id || item)
    );

    if (kelasIds.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Guru belum memiliki kelas yang ditugaskan.",
        siswa: [],
        kelas: [],
        stats: {
          total: 0,
          aktif: 0,
          nonaktif: 0,
        },
      });
    }

    // 4. Ambil daftar kelas
    const daftarKelas = await Kelas.find({
      _id: { $in: kelasIds },
    })
      .select("nama tingkat")
      .lean();

    // 5. Ambil siswa berdasarkan kelas yang diajar guru
    const daftarSiswa = await User.find({
      role: "siswa",
      kelasId: { $in: kelasIds },
    })
      .select(
        "name email kelas kelasId jurusanId jenisKelamin status createdAt"
      )
      .sort({ name: 1 })
      .lean();

    // 6. Ambil informasi jurusan secara terpisah
    const jurusanIds = [
      ...new Set(
        daftarSiswa
          .map((item: any) => item.jurusanId?.toString())
          .filter(Boolean)
      ),
    ];

    const daftarJurusan = jurusanIds.length
      ? await Jurusan.find({
          _id: { $in: jurusanIds },
        })
          .select("nama")
          .lean()
      : [];

    const kelasMap = new Map(
      daftarKelas.map((item: any) => [
        String(item._id),
        item,
      ])
    );

    const jurusanMap = new Map(
      daftarJurusan.map((item: any) => [
        String(item._id),
        item,
      ])
    );

    // 7. Susun data untuk halaman
    const siswa = daftarSiswa.map((item: any) => {
      const kelasId = String(item.kelasId || "");
      const kelasData: any = kelasMap.get(kelasId);

      const jurusanId = String(item.jurusanId || "");
      const jurusanData: any = jurusanMap.get(jurusanId);

      return {
        _id: String(item._id),
        nama: item.name || "-",
        email: item.email || "-",
        kelas: kelasData?.nama || item.kelas || "-",
        kelasId,
        tingkat: kelasData?.tingkat || "-",
        jurusan: jurusanData?.nama || "-",
        jenisKelamin: item.jenisKelamin || "-",
        status: item.status || "Aktif",
        tanggalDaftar: item.createdAt || null,
      };
    });

    // 8. Statistik siswa
    const stats = {
      total: siswa.length,
      aktif: siswa.filter((item) => item.status === "Aktif").length,
      nonaktif: siswa.filter((item) => item.status === "Nonaktif").length,
    };

    return NextResponse.json({
      success: true,
      message: "Data siswa berhasil diambil.",
      siswa,
      kelas: daftarKelas.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama,
        tingkat: item.tingkat,
      })),
      stats,
    });
  } catch (error) {
    console.error("GET DATA SISWA GURU ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat mengambil data siswa.",
      },
      { status: 500 }
    );
  }
}
