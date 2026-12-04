
import { NextResponse } from "next/server";
import {connectDB} from "@/lib/mongodb";
import User from "@/models/User";
import MataPelajaran from "@/models/MataPelajaran";
import { getGuruLogin } from "@/lib/auth-guru";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    // Ambil akun guru dari autentikasi yang sudah digunakan project.
    const guruLogin = await getGuruLogin();

    if (!guruLogin) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi login guru tidak ditemukan. Silakan login kembali.",
        },
        { status: 401 }
      );
    }

    // Ambil ulang data guru beserta relasinya.
    const guru = await User.findOne({
      _id: guruLogin._id,
      role: "guru",
    })
      .select("name email kelasDiajar mapelDiajar")
      .populate("kelasDiajar", "nama tingkat")
      .populate("mapelDiajar", "nama kode kategori warna kurikulumTerpenuhi totalKurikulum")
      .lean();

    if (!guru) {
      return NextResponse.json(
        {
          success: false,
          message: "Data guru tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    const kelasDiajar = Array.isArray(guru.kelasDiajar)
      ? guru.kelasDiajar
      : [];

    const mapelDiajar = Array.isArray(guru.mapelDiajar)
      ? guru.mapelDiajar
      : [];

    const kelasIds = kelasDiajar.map((kelas: any) =>
      String(kelas._id || kelas)
    );

    const jumlahSiswa = kelasIds.length
      ? await User.countDocuments({
          role: "siswa",
          kelasId: { $in: kelasIds },
          status: "Aktif",
        })
      : 0;

    const daftarMapel = mapelDiajar
      .filter((mapel: any) => mapel && mapel._id)
      .map((mapel: any) => {
        const terpenuhi = Number(mapel.kurikulumTerpenuhi || 0);
        const total = Number(mapel.totalKurikulum || 0);

        const progres =
          total > 0
            ? Math.min(100, Math.round((terpenuhi / total) * 100))
            : 0;

        return {
          _id: String(mapel._id),
          nama: mapel.nama || "Tanpa Nama",
          kode: mapel.kode || "",
          kategori: mapel.kategori || "Wajib",
          warna: mapel.warna || "hijau",
          kurikulumTerpenuhi: terpenuhi,
          totalKurikulum: total,
          progres,
          jumlahSiswa,
          kelas: kelasDiajar.map((kelas: any) => ({
            _id: String(kelas._id || kelas),
            nama: kelas.nama || "Kelas",
            tingkat: kelas.tingkat || "",
          })),
        };
      });

    const totalKurikulum = daftarMapel.reduce(
      (total: number, mapel: any) =>
        total + mapel.totalKurikulum,
      0
    );

    const kurikulumTerpenuhi = daftarMapel.reduce(
      (total: number, mapel: any) =>
        total + mapel.kurikulumTerpenuhi,
      0
    );

    const rataRataProgres =
      totalKurikulum > 0
        ? Math.round(
            (kurikulumTerpenuhi / totalKurikulum) * 100
          )
        : 0;

    return NextResponse.json({
      success: true,
      guru: {
        id: String(guru._id),
        nama: guru.name,
        email: guru.email,
      },
      mapel: daftarMapel,
      kelas: kelasDiajar.map((kelas: any) => ({
        _id: String(kelas._id || kelas),
        nama: kelas.nama || "Kelas",
        tingkat: kelas.tingkat || "",
      })),
      stats: {
        totalJamMengajar: 0,
        totalSiswa: jumlahSiswa,
        rataRataProgres,
        tugasBelumDinilai: 0,
      },
    });
  } catch (error) {
    console.error("GET GURU MAPEL ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data mata pelajaran.",
      },
      { status: 500 }
    );
  }
}
