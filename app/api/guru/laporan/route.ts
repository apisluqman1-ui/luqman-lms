
import { NextRequest, NextResponse } from "next/server";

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

function responseError(message: string, status = 500) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return responseError("Silakan login sebagai guru.", 401);
    }

    const kelasIds = (guru.kelasDiajar || [])
      .map((item: any) => getId(item))
      .filter(Boolean);

    const mapelIds = (guru.mapelDiajar || [])
      .map((item: any) => getId(item))
      .filter(Boolean);

    if (kelasIds.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Akun guru belum memiliki kelas yang diajar.",
        guru: { nama: guru.name || "Guru" },
        kelas: [],
        mapel: [],
        siswa: [],
        selectedMapelId: "",
        stats: {
          jumlahSiswa: 0,
          rataRata: 0,
          ketuntasan: 0,
          kelulusan: 0,
          tuntas: 0,
          remedial: 0,
        },
      });
    }

    const [dataKelas, dataMapel] = await Promise.all([
      Kelas.find({ _id: { $in: kelasIds } })
        .select("nama tingkat")
        .lean(),

      MataPelajaran.find({ _id: { $in: mapelIds } })
        .select("nama kode")
        .lean(),
    ]);

    const requestedMapelId =
      request.nextUrl.searchParams.get("mapelId") || "";

    const mapelValid = dataMapel.find(
      (item: any) => String(item._id) === requestedMapelId
    );

    const selectedMapelId = mapelValid
      ? String(mapelValid._id)
      : String(dataMapel[0]?._id || "");

    const siswaDatabase = await User.find({
      role: "siswa",
      kelasId: { $in: kelasIds },
      status: "Aktif",
    })
      .select("_id name email kelasId status")
      .populate("kelasId", "nama tingkat")
      .sort({ name: 1 })
      .lean();

    const siswaIds = siswaDatabase.map((item: any) => item._id);

    let nilaiDatabase: any[] = [];

    if (siswaIds.length > 0 && selectedMapelId) {
      nilaiDatabase = await Nilai.find({
        guruId: guru._id,
        mapelId: selectedMapelId,
        siswaId: { $in: siswaIds },
      }).lean();
    }

    const nilaiMap = new Map<string, any>();

    nilaiDatabase.forEach((item: any) => {
      nilaiMap.set(getId(item.siswaId), item);
    });

    const siswa = siswaDatabase.map((item: any) => {
      const nilai = nilaiMap.get(String(item._id));
      const kelas = item.kelasId;

      const tugas = nilai?.tugas ?? null;
      const kuis = nilai?.kuis ?? null;
      const ujian = nilai?.ujianTengah ?? null;

      const nilaiTerisi =
        tugas !== null && kuis !== null && ujian !== null;

      const nilaiAkhir = nilaiTerisi
        ? Number(((Number(tugas) + Number(kuis) + Number(ujian)) / 3).toFixed(1))
        : null;

      const status =
        nilaiAkhir === null
          ? "Belum ada nilai"
          : nilaiAkhir >= 75
          ? "Tuntas"
          : "Remedial";

      return {
        _id: String(item._id),
        nama: item.name || "Tanpa nama",
        email: item.email || "",
        kelas:
          kelas && typeof kelas === "object"
            ? kelas.nama || "-"
            : "-",
        kelasId: getId(kelas),
        tugas,
        kuis,
        uts: ujian,
        uas: null,
        kehadiran: null,
        nilaiAkhir,
        status,
      };
    });

    const nilaiTerisi = siswa.filter(
      (item: any) => item.nilaiAkhir !== null
    );

    const jumlahSiswa = siswa.length;
    const tuntas = siswa.filter(
      (item: any) => item.status === "Tuntas"
    ).length;
    const remedial = siswa.filter(
      (item: any) => item.status === "Remedial"
    ).length;

    const rataRata =
      nilaiTerisi.length > 0
        ? Number(
            (
              nilaiTerisi.reduce(
                (total: number, item: any) =>
                  total + Number(item.nilaiAkhir),
                0
              ) / nilaiTerisi.length
            ).toFixed(1)
          )
        : 0;

    const ketuntasan =
      jumlahSiswa > 0
        ? Math.round((tuntas / jumlahSiswa) * 100)
        : 0;

    const kelulusan =
      nilaiTerisi.length > 0
        ? Math.round((tuntas / nilaiTerisi.length) * 100)
        : 0;

    return NextResponse.json({
      success: true,
      guru: {
        nama: guru.name || "Guru",
      },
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
      siswa,
      stats: {
        jumlahSiswa,
        rataRata,
        ketuntasan,
        kelulusan,
        tuntas,
        remedial,
      },
    });
  } catch (error) {
    console.error("GET LAPORAN GURU ERROR:", error);

    return responseError(
      error instanceof Error
        ? error.message
        : "Gagal mengambil laporan akademik."
    );
  }
}
