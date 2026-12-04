import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Tugas from "@/models/tugas";

export async function GET() {
  try {
    await connectDB();

    // Ambil data siswa dan tugas dari MongoDB
    const siswa = await User.find({ role: "siswa" })
      .select("name email kelas jurusanId status")
      .lean();

    const tugas = await Tugas.find({})
      .sort({ createdAt: -1 })
      .lean();

    // Kelompokkan siswa berdasarkan kelas
    const kelasMap = new Map<string, number>();

    siswa.forEach((item: any) => {
      const namaKelas = item.kelas || "Belum ada kelas";
      kelasMap.set(namaKelas, (kelasMap.get(namaKelas) || 0) + 1);
    });

    const kelas = Array.from(kelasMap.entries()).map(
      ([nama, jumlah]) => ({
        nama,
        jumlahSiswa: jumlah,
      })
    );

    const tugasAktif = tugas.filter(
      (item: any) => item.status === "Aktif"
    );

    const tugasSelesai = tugas.filter(
      (item: any) => item.status === "Selesai"
    );

    return NextResponse.json({
      success: true,
      statistik: {
        totalSiswa: siswa.length,
        totalKelas: kelas.length,
        tugasAktif: tugasAktif.length,
        tugasSelesai: tugasSelesai.length,
      },
      kelas,
      tugasTerbaru: tugas.slice(0, 5).map((item: any) => ({
        id: item._id.toString(),
        judul: item.title,
        mataPelajaran: item.courseName,
        kelas: item.grade,
        deadline: item.deadline,
        status: item.status,
        jumlahPengumpulan: item.submittedCount || 0,
        totalSiswa: item.totalStudents || 0,
      })),
    });
  } catch (error) {
    console.error("Dashboard guru error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data dashboard guru",
      },
      { status: 500 }
    );
  }
}