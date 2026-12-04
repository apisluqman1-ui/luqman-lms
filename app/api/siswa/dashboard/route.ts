
import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import User from "../../../../models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    const siswa = await User.findOne({
      role: "siswa",
      status: "Aktif",
    })
      .select("name email kelas kelasId jurusanId")
      .lean();

    const totalSiswaAktif = await User.countDocuments({
      role: "siswa",
      status: "Aktif",
    });

    return NextResponse.json({
      success: true,
      siswa: siswa
        ? {
            id: siswa._id.toString(),
            nama: siswa.name,
            email: siswa.email,
            kelas: siswa.kelas || "Belum ditentukan",
            jurusan: "Belum ditentukan",
          }
        : null,
      totalSiswaAktif,
      mataPelajaran: [],
      tugas: [],
      materi: [],
      nilai: [],
      statistikMingguan: [],
      pesan:
        "Data mata pelajaran, tugas, materi, dan nilai menunggu model database terkait.",
    });
  } catch (error) {
    console.error("Siswa Dashboard API:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data dashboard siswa.",
      },
      { status: 500 }
    );
  }
}
