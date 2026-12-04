
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { getGuruLogin } from "@/lib/auth-guru";

import Tugas from "@/models/tugas";
import Pengumpulan from "@/models/pengumpulan";
import User from "@/models/User";
import Kelas from "@/models/Kelas";
import MataPelajaran from "@/models/MataPelajaran";

export const dynamic = "force-dynamic";

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function getId(value: any): string {
  if (!value) return "";
  return String(value._id || value);
}

function validObjectId(value: unknown): boolean {
  return (
    typeof value === "string" &&
    mongoose.Types.ObjectId.isValid(value)
  );
}

// ========================================
// GET DATA TUGAS GURU
// ========================================
export async function GET() {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return jsonError("Silakan login sebagai guru.", 401);
    }

    const guruId = new mongoose.Types.ObjectId(
      String(guru._id)
    );

    const kelasIds = (guru.kelasDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    const mapelIds = (guru.mapelDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    // Ambil tugas milik guru
    const dataTugas: any[] = await Tugas.find({
      guruId,
    })
      .sort({ createdAt: -1 })
      .lean();

    // Ambil pilihan kelas dan mata pelajaran guru
    const [dataKelas, dataMapel] = await Promise.all([
      kelasIds.length > 0
        ? Kelas.find({
            _id: { $in: kelasIds },
          })
            .select("nama tingkat")
            .lean()
        : [],

      mapelIds.length > 0
        ? MataPelajaran.find({
            _id: { $in: mapelIds },
          })
            .select("nama kode")
            .lean()
        : [],
    ]);

    const tugasIds = dataTugas.map(
      (item: any) => item._id
    );

    // Ambil jumlah siswa untuk setiap kelas
    const daftarKelas = kelasIds.length > 0
      ? await User.find({
          role: "siswa",
          kelasId: { $in: kelasIds },
          status: "Aktif",
        })
          .select("_id kelasId name")
          .lean()
      : [];

    // Ambil data pengumpulan
    const dataPengumpulan: any[] =
      tugasIds.length > 0
        ? await Pengumpulan.find({
            tugasId: { $in: tugasIds },
          })
            .sort({ createdAt: -1 })
            .populate("siswaId", "name")
            .populate("tugasId", "judul mapelId")
            .limit(10)
            .lean()
        : [];

    // ========================================
    // FORMAT DATA TUGAS
    // ========================================
    const tugas = await Promise.all(
      dataTugas.map(async (item: any) => {
        const kelasId = getId(item.kelasId);
        const mapelId = getId(item.mapelId);

        const kelasData = dataKelas.find(
          (kelas: any) =>
            String(kelas._id) === kelasId
        );

        const mapelData = dataMapel.find(
          (mapel: any) =>
            String(mapel._id) === mapelId
        );

        const totalSiswa = daftarKelas.filter(
          (siswa: any) =>
            getId(siswa.kelasId) === kelasId
        ).length;

        const terkumpul = await Pengumpulan.countDocuments({
          tugasId: item._id,
        });

        const progress =
          totalSiswa > 0
            ? Math.round((terkumpul / totalSiswa) * 100)
            : 0;

        const deadline = item.tanggalDeadline
          ? new Date(item.tanggalDeadline)
          : null;

        const terlambat = deadline
          ? deadline.getTime() < Date.now()
          : false;

        const status = deadline && terlambat
          ? "Selesai"
          : "Aktif";

        return {
          _id: String(item._id),
          judul: item.judul || "",
          deskripsi: item.deskripsi || "",

          mapel: mapelData?.nama || "-",
          mapelId,

          kelas: kelasData?.nama || "-",
          kelasId,

          tanggalDeadline: deadline
            ? deadline.toISOString()
            : "",

          status,
          totalSiswa,
          terkumpul,
          progress,
          terlambat,
        };
      })
    );

    // ========================================
    // AKTIVITAS PENGUMPULAN
    // ========================================
    const aktivitas = dataPengumpulan.map(
      (item: any) => {
        const siswa = item.siswaId;
        const tugasItem = item.tugasId;

        const tanggal =
          item.createdAt ||
          item.updatedAt ||
          new Date();

        return {
          _id: String(item._id),

          namaSiswa:
            siswa && typeof siswa === "object"
              ? siswa.name || "Siswa"
              : "Siswa",

          judulTugas:
            tugasItem && typeof tugasItem === "object"
              ? tugasItem.judul || "Tugas"
              : "Tugas",

          mapel: "",
          namaFile: item.namaFile || "",
          ukuranFile: item.ukuranFile || "",
          status: item.status || "Dikumpulkan",
          tanggal: new Date(tanggal).toISOString(),
        };
      }
    );

    // ========================================
    // TENGGAT MENDATANG
    // ========================================
    const sekarang = Date.now();

    const tenggat = tugas
      .filter((item: any) => {
        const deadline = new Date(
          item.tanggalDeadline
        ).getTime();

        return (
          Number.isFinite(deadline) &&
          deadline >= sekarang
        );
      })
      .sort(
        (a: any, b: any) =>
          new Date(a.tanggalDeadline).getTime() -
          new Date(b.tanggalDeadline).getTime()
      )
      .slice(0, 5);

    // ========================================
    // STATISTIK
    // ========================================
    const tugasAktif = tugas.filter(
      (item: any) => item.status === "Aktif"
    ).length;

    const tugasSelesai = tugas.filter(
      (item: any) => item.status === "Selesai"
    ).length;

    const tigaHari = 3 * 24 * 60 * 60 * 1000;

    const deadlineDekat = tugas.filter(
      (item: any) => {
        const deadline = new Date(
          item.tanggalDeadline
        ).getTime();

        return (
          Number.isFinite(deadline) &&
          deadline >= sekarang &&
          deadline - sekarang <= tigaHari
        );
      }
    ).length;

    const menungguPenilaian = dataPengumpulan.filter(
      (item: any) =>
        !["Dinilai", "Selesai"].includes(
          item.status || ""
        )
    ).length;

    const jumlahPengumpulan =
      await Pengumpulan.countDocuments({
        tugasId: { $in: tugasIds },
      });

    return NextResponse.json({
      success: true,
      message: "Data tugas berhasil diambil.",

      guru: {
        _id: String(guru._id),
        nama: guru.name || "Guru",
      },

      tugas,

      kelas: dataKelas.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama || "-",
      })),

      mapel: dataMapel.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama || "-",
      })),

      aktivitas,

      tenggat,

      stats: {
        tugasAktif,
        menungguPenilaian,
        deadlineDekat,
        tugasSelesai,
        jumlahPengumpulan,
        jumlahSiswa: daftarKelas.length,
      },
    });
  } catch (error) {
    console.error("GET GURU TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data tugas.",
        detail:
          process.env.NODE_ENV === "development" &&
          error instanceof Error
            ? error.message
            : undefined,
      },
      { status: 500 }
    );
  }
}

// ========================================
// POST TAMBAH TUGAS
// ========================================
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return jsonError("Silakan login kembali.", 401);
    }

    let body: any;

    try {
      body = await request.json();
    } catch {
      return jsonError(
        "Format data yang dikirim tidak valid.",
        400
      );
    }

    const {
      judul,
      deskripsi,
      mapelId,
      kelasId,
      tanggalDeadline,
      lampiranUrl,
    } = body || {};

    if (
      !judul ||
      !String(judul).trim() ||
      !validObjectId(mapelId) ||
      !validObjectId(kelasId) ||
      !tanggalDeadline
    ) {
      return jsonError(
        "Lengkapi judul, mata pelajaran, kelas, dan deadline.",
        400
      );
    }

    const deadline = new Date(tanggalDeadline);

    if (Number.isNaN(deadline.getTime())) {
      return jsonError(
        "Tanggal deadline tidak valid.",
        400
      );
    }

    const kelasIds = (guru.kelasDiajar || [])
      .map((item: any) => getId(item));

    const mapelIds = (guru.mapelDiajar || [])
      .map((item: any) => getId(item));

    if (!kelasIds.includes(String(kelasId))) {
      return jsonError(
        "Guru tidak memiliki akses ke kelas tersebut.",
        403
      );
    }

    if (!mapelIds.includes(String(mapelId))) {
      return jsonError(
        "Guru tidak memiliki akses ke mata pelajaran tersebut.",
        403
      );
    }

    const [kelas, mapel] = await Promise.all([
      Kelas.findById(kelasId).select("_id nama"),
      MataPelajaran.findById(mapelId).select("_id nama"),
    ]);

    if (!kelas || !mapel) {
      return jsonError(
        "Kelas atau mata pelajaran tidak ditemukan.",
        404
      );
    }

    const tugasBaru = await Tugas.create({
      guruId: guru._id,
      kelasId: kelas._id,
      mapelId: mapel._id,

      judul: String(judul).trim(),
      deskripsi: String(deskripsi || "").trim(),

      tanggalDeadline: deadline,

      lampiranUrl: String(
        lampiranUrl || ""
      ).trim(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Tugas berhasil dibuat.",
        tugas: {
          _id: String(tugasBaru._id),
          judul: tugasBaru.judul,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST GURU TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal membuat tugas.",
        detail:
          process.env.NODE_ENV === "development" &&
          error instanceof Error
            ? error.message
            : undefined,
      },
      { status: 500 }
    );
  }
}
