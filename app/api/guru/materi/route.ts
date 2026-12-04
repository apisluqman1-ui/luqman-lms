
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import {connectDB} from "@/lib/mongodb";
import { getGuruLogin } from "@/lib/auth-guru";
import User from "@/models/User";
import Materi from "@/models/Materi";
import MataPelajaran from "@/models/MataPelajaran";

export const dynamic = "force-dynamic";

const TIPE_MATERI = [
  "PDF",
  "Video",
  "Dokumen",
  "Modul Interaktif",
];

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Sesi guru tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const mapelIds = Array.isArray(guru.mapelDiajar)
      ? guru.mapelDiajar.map((item: any) => String(item._id || item))
      : [];

    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = 5;
    const search = (searchParams.get("search") || "").trim();
    const mapelFilter = searchParams.get("mapel") || "semua";

    const filter: any = {
      mapelId: {
        $in: mapelIds.filter((id: string) =>
          mongoose.Types.ObjectId.isValid(id)
        ),
      },
    };

    if (
      mapelFilter !== "semua" &&
      mongoose.Types.ObjectId.isValid(mapelFilter)
    ) {
      filter.mapelId = new mongoose.Types.ObjectId(mapelFilter);
    }

    if (search) {
      filter.$or = [
        { judul: { $regex: search, $options: "i" } },
        { topik: { $regex: search, $options: "i" } },
      ];
    }

    const [materi, total, semuaMateri, daftarMapel] = await Promise.all([
      Materi.find(filter)
        .populate("mapelId", "nama kode")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Materi.countDocuments(filter),

      Materi.find({
        mapelId: {
          $in: mapelIds.filter((id: string) =>
            mongoose.Types.ObjectId.isValid(id)
          ),
        },
      }).lean(),

      MataPelajaran.find({
        _id: {
          $in: mapelIds.filter((id: string) =>
            mongoose.Types.ObjectId.isValid(id)
          ),
        },
      })
        .select("nama kode")
        .sort({ nama: 1 })
        .lean(),
    ]);

    const jumlahPDF = semuaMateri.filter(
      (item: any) => item.tipe === "PDF"
    ).length;

    const jumlahVideo = semuaMateri.filter(
      (item: any) => item.tipe === "Video"
    ).length;

    const jumlahModul = semuaMateri.filter(
      (item: any) => item.tipe === "Modul Interaktif"
    ).length;

    const totalByte = semuaMateri.reduce((total: number, item: any) => {
      const angka = parseFloat(String(item.ukuran || "0").replace(",", "."));
      const ukuran = String(item.ukuran || "").toUpperCase();

      if (!Number.isFinite(angka)) return total;
      if (ukuran.includes("GB")) return total + angka * 1024;
      if (ukuran.includes("MB")) return total + angka;
      if (ukuran.includes("KB")) return total + angka / 1024;

      return total;
    }, 0);

    const totalPenyimpanan =
      totalByte >= 1024
        ? `${(totalByte / 1024).toFixed(2)} GB`
        : `${totalByte.toFixed(1)} MB`;

    return NextResponse.json({
      success: true,
      guru: {
        id: String(guru._id),
        nama: guru.name,
      },
      materi: materi.map((item: any) => ({
        _id: String(item._id),
        judul: item.judul,
        topik: item.topik || "",
        tipe: item.tipe,
        ukuran: item.ukuran || "-",
        fileUrl: item.fileUrl || "",
        tanggal: item.createdAt,
        mapel: item.mapelId
          ? {
              _id: String(item.mapelId._id),
              nama: item.mapelId.nama,
              kode: item.mapelId.kode || "",
            }
          : null,
      })),
      mapel: daftarMapel.map((item: any) => ({
        _id: String(item._id),
        nama: item.nama,
        kode: item.kode || "",
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      stats: {
        totalMateri: semuaMateri.length,
        jumlahPDF,
        jumlahVideo,
        jumlahModul,
        totalPenyimpanan,
      },
    });
  } catch (error) {
    console.error("GET GURU MATERI ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data materi." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Sesi guru tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const judul = String(body.judul || "").trim();
    const topik = String(body.topik || "").trim();
    const tipe = String(body.tipe || "PDF");
    const ukuran = String(body.ukuran || "-").trim();
    const fileUrl = String(body.fileUrl || "").trim();
    const mapelId = String(body.mapelId || "");

    if (!judul || !mapelId) {
      return NextResponse.json(
        { success: false, message: "Judul dan mata pelajaran wajib diisi." },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(mapelId)) {
      return NextResponse.json(
        { success: false, message: "ID mata pelajaran tidak valid." },
        { status: 400 }
      );
    }

    if (!TIPE_MATERI.includes(tipe)) {
      return NextResponse.json(
        { success: false, message: "Tipe materi tidak valid." },
        { status: 400 }
      );
    }

    const guruTerbaru = await User.findOne({
      _id: guru._id,
      role: "guru",
    }).select("mapelDiajar");

    const mapelGuru = (guruTerbaru?.mapelDiajar || []).map(
      (id: any) => String(id)
    );

    if (!mapelGuru.includes(mapelId)) {
      return NextResponse.json(
        { success: false, message: "Anda tidak ditugaskan mengajar mata pelajaran ini." },
        { status: 403 }
      );
    }

    const mapelAda = await MataPelajaran.exists({ _id: mapelId });

    if (!mapelAda) {
      return NextResponse.json(
        { success: false, message: "Mata pelajaran tidak ditemukan." },
        { status: 404 }
      );
    }

    const materiBaru = await Materi.create({
      judul,
      topik,
      tipe,
      ukuran,
      fileUrl,
      mapelId,
      uploadedBy: guru._id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Materi berhasil ditambahkan.",
        materi: {
          _id: String(materiBaru._id),
          judul: materiBaru.judul,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST GURU MATERI ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menyimpan materi." },
      { status: 500 }
    );
  }
}
