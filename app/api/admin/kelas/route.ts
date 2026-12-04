
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Kelas from "@/models/Kelas";
import Jurusan from "@/models/Jurusan";
import User from "@/models/User";

export const runtime = "nodejs";

function errorResponse(message: string, status = 500) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

// GET: mengambil semua kelas beserta jurusannya
export async function GET() {
  try {
    await connectDB();

    const kelas = await Kelas.find()
      .populate("jurusanId", "nama kode")
      .sort({ tingkat: 1, nama: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      kelas: kelas.map((item: any) => ({
        id: String(item._id),
        nama: item.nama,
        tingkat: item.tingkat,
        jurusan: item.jurusanId
          ? {
              id: String(item.jurusanId._id),
              nama: item.jurusanId.nama,
              kode: item.jurusanId.kode,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("GET KELAS ERROR:", error);
    return errorResponse("Gagal mengambil data kelas.");
  }
}

// POST: menambahkan kelas baru
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const nama = String(body.nama || "").trim();
    const tingkat = String(body.tingkat || "");
    const jurusanId = String(body.jurusanId || "");

    if (!nama || !tingkat || !jurusanId) {
      return errorResponse("Nama, tingkat, dan jurusan wajib diisi.", 400);
    }

    if (!["X", "XI", "XII"].includes(tingkat)) {
      return errorResponse("Tingkat kelas tidak valid.", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(jurusanId)) {
      return errorResponse("ID jurusan tidak valid.", 400);
    }

    const jurusan = await Jurusan.findById(jurusanId);

    if (!jurusan) {
      return errorResponse("Jurusan tidak ditemukan.", 404);
    }

    const existing = await Kelas.findOne({
      nama: { $regex: `^${nama.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      jurusanId,
    });

    if (existing) {
      return errorResponse("Kelas dengan nama tersebut sudah ada di jurusan ini.", 409);
    }

    const newKelas = await Kelas.create({
      nama,
      tingkat,
      jurusanId,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Kelas berhasil ditambahkan.",
        kelas: {
          id: String(newKelas._id),
          nama: newKelas.nama,
          tingkat: newKelas.tingkat,
          jurusan: {
            id: String(jurusan._id),
            nama: jurusan.nama,
            kode: jurusan.kode,
          },
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST KELAS ERROR:", error);

    if (error?.code === 11000) {
      return errorResponse("Kelas tersebut sudah terdaftar.", 409);
    }

    return errorResponse("Gagal menyimpan data kelas.");
  }
}

// PATCH: mengedit kelas
export async function PATCH(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const id = String(body.id || "");
    const nama = String(body.nama || "").trim();
    const tingkat = String(body.tingkat || "");
    const jurusanId = String(body.jurusanId || "");

    if (!id || !nama || !tingkat || !jurusanId) {
      return errorResponse("Data kelas belum lengkap.", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("ID kelas tidak valid.", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(jurusanId)) {
      return errorResponse("ID jurusan tidak valid.", 400);
    }

    if (!["X", "XI", "XII"].includes(tingkat)) {
      return errorResponse("Tingkat kelas tidak valid.", 400);
    }

    const kelas = await Kelas.findById(id);

    if (!kelas) {
      return errorResponse("Kelas tidak ditemukan.", 404);
    }

    const jurusan = await Jurusan.findById(jurusanId);

    if (!jurusan) {
      return errorResponse("Jurusan tidak ditemukan.", 404);
    }

    const duplicate = await Kelas.findOne({
      _id: { $ne: id },
      nama: { $regex: `^${nama.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      jurusanId,
    });

    if (duplicate) {
      return errorResponse("Nama kelas sudah digunakan pada jurusan tersebut.", 409);
    }

    kelas.nama = nama;
    kelas.tingkat = tingkat;
    kelas.jurusanId = jurusan._id;

    await kelas.save();

    // Sinkronkan data jurusan dan nama kelas pada akun siswa terkait.
    await User.updateMany(
      { kelasId: kelas._id, role: "siswa" },
      {
        $set: {
          kelas: nama,
          jurusanId: jurusan._id,
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Data kelas berhasil diperbarui.",
    });
  } catch (error) {
    console.error("PATCH KELAS ERROR:", error);
    return errorResponse("Gagal memperbarui data kelas.");
  }
}

// DELETE: menghapus kelas
export async function DELETE(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const id = String(body.id || "");

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("ID kelas tidak valid.", 400);
    }

    const kelas = await Kelas.findById(id);

    if (!kelas) {
      return errorResponse("Kelas tidak ditemukan.", 404);
    }

    const siswaTerdaftar = await User.countDocuments({
      role: "siswa",
      kelasId: kelas._id,
    });

    if (siswaTerdaftar > 0) {
      return errorResponse(
        `Kelas tidak bisa dihapus karena masih digunakan oleh ${siswaTerdaftar} siswa.`,
        409
      );
    }

    await Kelas.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Kelas berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE KELAS ERROR:", error);
    return errorResponse("Gagal menghapus data kelas.");
  }
}
