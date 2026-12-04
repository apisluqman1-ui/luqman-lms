
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

import User from "@/models/User";
import MataPelajaran from "@/models/MataPelajaran";
import Tugas from "@/models/tugas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    // Mengambil statistik dari MongoDB secara bersamaan
    const [
      totalSiswa,
      totalGuru,
      totalMataPelajaran,
      totalTugas,
      siswaTerbaru,
    ] = await Promise.all([
      User.countDocuments({ role: "siswa" }),

      User.countDocuments({ role: "guru" }),

      MataPelajaran.countDocuments(),

      Tugas.countDocuments(),

      User.find({ role: "siswa" })
        .select("name email createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Format data siswa untuk dikirim ke frontend
    const formattedStudents = siswaTerbaru.map((student: any) => ({
      id: String(student._id),
      name: student.name || "-",
      email: student.email || "-",
      createdAt: student.createdAt
        ? new Date(student.createdAt).toISOString()
        : null,
    }));

    return NextResponse.json(
      {
        success: true,

        stats: {
          totalSiswa,
          totalGuru,
          totalMataPelajaran,
          totalTugas,
        },

        siswaTerbaru: formattedStudents,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("DASHBOARD API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data dashboard.",
      },
      { status: 500 }
    );
  }
}
