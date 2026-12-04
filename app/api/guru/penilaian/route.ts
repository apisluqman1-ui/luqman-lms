
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { getGuruLogin } from "@/lib/auth-guru";

import User from "@/models/User";
import Kelas from "@/models/Kelas";
import MataPelajaran from "@/models/MataPelajaran";
import Nilai from "@/models/Nilai";

export const dynamic = "force-dynamic";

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

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function hitungNilai(tugas: number, kuis: number, ujian: number) {
  const nilaiAkhir = Number(
    ((tugas + kuis + ujian) / 3).toFixed(1)
  );

  return {
    nilaiAkhir,
    status: nilaiAkhir >= 75 ? "TUNTAS" : "REMIDIAL",
  };
}

// ========================================
// GET DATA PENILAIAN
// ========================================

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return jsonError("Silakan login sebagai guru.", 401);
    }

    const kelasIds = (guru.kelasDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    const mapelIds = (guru.mapelDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    const [dataKelas, dataMapel] = await Promise.all([
      Kelas.find({
        _id: { $in: kelasIds },
      })
        .select("nama tingkat")
        .lean(),

      MataPelajaran.find({
        _id: { $in: mapelIds },
      })
        .select("nama kode")
        .lean(),
    ]);

    if (kelasIds.length === 0 || mapelIds.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Guru belum memiliki kelas atau mata pelajaran.",
        siswa: [],
        kelas: dataKelas,
        mapel: dataMapel,
        selectedMapelId: "",
        stats: {
          jumlahSiswa: 0,
          rataRata: 0,
          tuntas: 0,
          remedial: 0,
        },
      });
    }

    const requestedMapelId =
      request.nextUrl.searchParams.get("mapelId");

    const selectedMapel = dataMapel.find(
      (item: any) =>
        String(item._id) === requestedMapelId
    );

    const selectedMapelId = String(
      selectedMapel?._id || dataMapel[0]._id
    );

    const dataSiswa = await User.find({
      role: "siswa",
      kelasId: { $in: kelasIds },
      status: "Aktif",
    })
      .select("name email kelasId status")
      .populate("kelasId", "nama tingkat")
      .sort({ name: 1 })
      .lean();

    const siswaIds = dataSiswa.map(
      (item: any) => item._id
    );

    let dataNilai: any[] = [];

    if (siswaIds.length > 0) {
      dataNilai = await Nilai.find({
        guruId: guru._id,
        mapelId: selectedMapelId,
        siswaId: { $in: siswaIds },
      }).lean();
    }

    const nilaiBySiswa = new Map<string, any>();

    dataNilai.forEach((item: any) => {
      nilaiBySiswa.set(getId(item.siswaId), item);
    });

    const siswa = dataSiswa.map((item: any) => {
      const nilai = nilaiBySiswa.get(String(item._id));

      const tugas = nilai ? Number(nilai.tugas ?? 0) : null;
      const kuis = nilai ? Number(nilai.kuis ?? 0) : null;
      const ujian = nilai
        ? Number(nilai.ujianTengah ?? 0)
        : null;

      const hasil =
        nilai && tugas !== null && kuis !== null && ujian !== null
          ? hitungNilai(tugas, kuis, ujian)
          : null;

      const kelasSiswa = item.kelasId;

      return {
        _id: String(item._id),
        nama: item.name || "-",
        email: item.email || "",
        kelas:
          kelasSiswa && typeof kelasSiswa === "object"
            ? kelasSiswa.nama || "-"
            : "-",
        kelasId: getId(kelasSiswa),

        nilaiId: nilai ? String(nilai._id) : null,

        // Nama field disesuaikan dengan page.tsx lama
        nilaiTugas: tugas,
        nilaiKuis: kuis,
        nilaiUjian: ujian,

        nilaiAkhir: hasil?.nilaiAkhir ?? null,
        status: hasil?.status ?? "BELUM ADA NILAI",
        catatan: nilai?.catatan || "",
      };
    });

    const nilaiTerisi = siswa.filter(
      (item: any) => item.nilaiAkhir !== null
    );

    const rataRata =
      nilaiTerisi.length > 0
        ? nilaiTerisi.reduce(
            (total: number, item: any) =>
              total + item.nilaiAkhir,
            0
          ) / nilaiTerisi.length
        : 0;

    return NextResponse.json({
      success: true,
      message: "Data penilaian berhasil diambil.",
      siswa,

      kelas: dataKelas.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama || "-",
        tingkat: item.tingkat || "",
      })),

      mapel: dataMapel.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama || "-",
        kode: item.kode || "",
      })),

      selectedMapelId,

      stats: {
        jumlahSiswa: siswa.length,
        rataRata: Number(rataRata.toFixed(1)),
        tuntas: nilaiTerisi.filter(
          (item: any) => item.status === "TUNTAS"
        ).length,
        remedial: nilaiTerisi.filter(
          (item: any) => item.status === "REMIDIAL"
        ).length,
      },
    });
  } catch (error) {
    console.error("GET PENILAIAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data penilaian.",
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
// POST SIMPAN / UPDATE NILAI
// ========================================

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return jsonError("Silakan login sebagai guru.", 401);
    }

    let body: any;

    try {
      body = await request.json();
    } catch {
      return jsonError("Format data tidak valid.", 400);
    }

    const {
      siswaId,
      mapelId,
      nilaiTugas,
      nilaiKuis,
      nilaiUjian,
      catatan,
    } = body || {};

    if (
      !validObjectId(siswaId) ||
      !validObjectId(mapelId)
    ) {
      return jsonError(
        "ID siswa atau mata pelajaran tidak valid.",
        400
      );
    }

    const scores = [
      nilaiTugas,
      nilaiKuis,
      nilaiUjian,
    ];

    const validScores = scores.every((value) => {
      if (
        value === "" ||
        value === null ||
        value === undefined
      ) {
        return false;
      }

      const number = Number(value);

      return (
        Number.isFinite(number) &&
        number >= 0 &&
        number <= 100
      );
    });

    if (!validScores) {
      return jsonError(
        "Nilai harus berupa angka 0 sampai 100.",
        400
      );
    }

    const kelasIds = (guru.kelasDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    const mapelIds = (guru.mapelDiajar || [])
      .map((item: any) => getId(item))
      .filter((id: string) => validObjectId(id));

    if (
      !kelasIds.includes(String(
        (await User.findById(siswaId).select("kelasId").lean())?.kelasId
      ))
    ) {
      return jsonError(
        "Siswa tidak berada di kelas yang kamu ajar.",
        403
      );
    }

    if (!mapelIds.includes(String(mapelId))) {
      return jsonError(
        "Guru tidak memiliki akses ke mata pelajaran tersebut.",
        403
      );
    }

    const [siswa, mapel] = await Promise.all([
      User.findOne({
        _id: siswaId,
        role: "siswa",
        kelasId: { $in: kelasIds },
      })
        .select("_id kelasId name")
        .lean(),

      MataPelajaran.findOne({
        _id: mapelId,
      })
        .select("_id")
        .lean(),
    ]);

    if (!siswa) {
      return jsonError(
        "Siswa tidak ditemukan di kelas yang kamu ajar.",
        404
      );
    }

    if (!mapel) {
      return jsonError(
        "Mata pelajaran tidak ditemukan.",
        404
      );
    }

    const angkaTugas = Number(nilaiTugas);
    const angkaKuis = Number(nilaiKuis);
    const angkaUjian = Number(nilaiUjian);

    const guruId = new mongoose.Types.ObjectId(
      String(guru._id)
    );

    const siswaObjectId = new mongoose.Types.ObjectId(
      String(siswaId)
    );

    const mapelObjectId = new mongoose.Types.ObjectId(
      String(mapelId)
    );

    const dataNilai = await Nilai.findOneAndUpdate(
      {
        guruId,
        siswaId: siswaObjectId,
        mapelId: mapelObjectId,
      },
      {
        $set: {
          guruId,
          siswaId: siswaObjectId,
          kelasId: siswa.kelasId,
          mapelId: mapelObjectId,

          // Sesuai dengan model Nilai.ts
          tugas: angkaTugas,
          kuis: angkaKuis,
          ujianTengah: angkaUjian,

          catatan: String(catatan || "").trim(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    const hasil = hitungNilai(
      angkaTugas,
      angkaKuis,
      angkaUjian
    );

    return NextResponse.json({
      success: true,
      message: "Nilai siswa berhasil disimpan.",
      nilai: {
        ...dataNilai,
        nilaiTugas: angkaTugas,
        nilaiKuis: angkaKuis,
        nilaiUjian: angkaUjian,
        nilaiAkhir: hasil.nilaiAkhir,
        status: hasil.status,
      },
    });
  } catch (error) {
    console.error("POST PENILAIAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menyimpan nilai siswa.",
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
