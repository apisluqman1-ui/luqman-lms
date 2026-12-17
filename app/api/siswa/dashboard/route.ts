
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import MataPelajaran from "@/models/MataPelajaran";
import Tugas from "@/models/tugas";
import Materi from "@/models/Materi";
import Nilai from "@/models/Nilai";

export const dynamic = "force-dynamic";

type SessionPayload = {
  sub: string;
  email: string;
  role: string;
  exp: number;
};

function verifySession(token: string): SessionPayload | null {
  try {
    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      throw new Error("AUTH_SECRET belum diatur di .env.local");
    }

    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encodedPayload, signature] = parts;

    const expectedSignature = createHmac("sha256", secret)
      .update(encodedPayload)
      .digest("base64url");

    const received = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as SessionPayload;

    if (
      !payload.sub ||
      payload.role !== "siswa" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload;
  } catch (error) {
    console.error("SESSION ERROR:", error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("[DASHBOARD SISWA] Memeriksa sesi...");

    const token = request.cookies.get("lms_token")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi siswa tidak ditemukan. Silakan login kembali.",
        },
        { status: 401 }
      );
    }

    const session = verifySession(token);

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesi login tidak valid atau sudah kedaluwarsa.",
        },
        { status: 401 }
      );
    }

    console.log("[DASHBOARD SISWA] Menghubungkan database...");

    await connectDB();

    console.log("[DASHBOARD SISWA] Database terhubung.");

    const siswa = await User.findById(session.sub).lean();

    if (!siswa || siswa.role !== "siswa") {
      return NextResponse.json(
        {
          success: false,
          message: "Data siswa tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    console.log("[DASHBOARD SISWA] Mengambil data...");

    // Mata pelajaran
    const mataPelajaran = await MataPelajaran.find({})
      .sort({ nama: 1 })
      .lean();

    const mapelIds = mataPelajaran.map((item: any) => item._id);

    // Tugas berdasarkan kelas siswa
    const filterTugas: Record<string, any> = {};

    if (siswa.kelasId) {
      filterTugas.kelasId = siswa.kelasId;
    } else {
      // Jangan mengambil seluruh tugas jika siswa belum memiliki kelas.
      filterTugas.kelasId = null;
    }

    const tugas = await Tugas.find(filterTugas)
      .sort({ tanggalDeadline: 1 })
      .limit(20)
      .populate("mapelId", "nama")
      .lean();

    // Materi berdasarkan mata pelajaran
    const materi = await Materi.find({
      mapelId: { $in: mapelIds },
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("mapelId", "nama")
      .lean();

    // Nilai siswa yang sedang login
    const nilai = await Nilai.find({
      siswaId: siswa._id,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("mapelId", "nama")
      .lean();

    // Statistik dari catatan nilai minggu ini
    const now = new Date();
    const startOfWeek = new Date(now);
    const mondayOffset = (now.getDay() + 6) % 7;

    startOfWeek.setDate(now.getDate() - mondayOffset);
    startOfWeek.setHours(0, 0, 0, 0);

    const nilaiMingguan = await Nilai.find({
      siswaId: siswa._id,
      createdAt: { $gte: startOfWeek },
    })
      .select("createdAt")
      .lean();

    const hari = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

    const statistik = hari.map((namaHari, index) => ({
      hari: namaHari,
      aktivitas: nilaiMingguan.filter((item: any) => {
        const tanggal = new Date(item.createdAt);
        return (tanggal.getDay() + 6) % 7 === index;
      }).length,
    }));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tugasMendatang = tugas.filter((item: any) => {
      return (
        item.tanggalDeadline &&
        new Date(item.tanggalDeadline) >= today
      );
    });

    const completedSubjects = mataPelajaran.map((item: any) => {
      const total = Number(item.totalKurikulum) || 0;
      const terpenuhi = Number(item.kurikulumTerpenuhi) || 0;

      return {
        id: String(item._id),
        nama: item.nama,
        kode: item.kode || "",
        warna: item.warna || "green",
        progress:
          total > 0
            ? Math.min(100, Math.round((terpenuhi / total) * 100))
            : 0,
      };
    });

    const hasil = {
      success: true,

      siswa: {
        id: String(siswa._id),
        nama: siswa.name || "Siswa",
        email: siswa.email || "",
        kelas: siswa.kelas || siswa.kelasId || "-",
        jurusan: siswa.jurusanId || "-",
      },

      mataPelajaran: completedSubjects,

      tugas: tugasMendatang.map((item: any) => ({
        id: String(item._id),
        judul: item.judul || "",
        deskripsi: item.deskripsi || "",
        mapel:
          item.mapelId && typeof item.mapelId === "object"
            ? item.mapelId.nama
            : "Mata Pelajaran",
        deadline: item.tanggalDeadline,
        status: item.status || "",
      })),

      materi: materi.map((item: any) => ({
        id: String(item._id),
        judul: item.judul || "",
        topik: item.topik || "",
        tipe: item.tipe || "",
        fileUrl: item.fileUrl || "",
        mapel:
          item.mapelId && typeof item.mapelId === "object"
            ? item.mapelId.nama
            : "Mata Pelajaran",
        tanggal: item.createdAt,
      })),

      nilai: nilai.map((item: any) => ({
        id: String(item._id),
        tugas: item.tugas,
        kuis: item.kuis,
        ujianTengah: item.ujianTengah,
        mapel:
          item.mapelId && typeof item.mapelId === "object"
            ? item.mapelId.nama
            : "Mata Pelajaran",
        tanggal: item.createdAt,
      })),

      statistik,

      ringkasan: {
        jumlahMapel: mataPelajaran.length,
        jumlahTugas: tugasMendatang.length,
        jumlahMateri: materi.length,
        jumlahNilai: nilai.length,
      },
    };

    console.log("[DASHBOARD SISWA] Data berhasil diambil.");

    return NextResponse.json(hasil);
  } catch (error) {
    console.error("[DASHBOARD SISWA ERROR]:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil dashboard siswa.",
      },
      { status: 500 }
    );
  }
}
