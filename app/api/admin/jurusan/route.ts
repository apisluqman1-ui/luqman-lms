
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Jurusan from "@/models/Jurusan";
import Kelas from "@/models/Kelas";
import User from "@/models/User";
import mongoose from "mongoose";

export const runtime = "nodejs";

// GET: mengambil seluruh jurusan
export async function GET() {
  try {
    await connectDB();

    const jurusan = await Jurusan.find()
      .sort({ nama: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      jurusan: jurusan.map((item: any) => ({
        id: String(item._id),
        nama: item.nama,
        kode: item.kode,
        deskripsi: item.deskripsi || "",
      })),
    });
  } catch (error) {
    console.error("GET JURUSAN ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data jurusan." },
      { status: 500 }
    );
  }
}

// POST: menambahkan jurusan
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const nama = String(body.nama || "").trim();
    const kode = String(body.kode || "").trim().toUpperCase();
    const deskripsi = String(body.deskripsi || "").trim();

    if (!nama || !kode) {
      return NextResponse.json(
        { success: false, message: "Nama dan kode jurusan wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await Jurusan.findOne({
      $or: [{ nama }, { kode }],
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "Nama atau kode jurusan sudah digunakan." },
        { status: 409 }
      );
    }

    const newJurusan = await Jurusan.create({
      nama,
      kode,
      deskripsi,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Jurusan berhasil ditambahkan.",
        jurusan: {
          id: String(newJurusan._id),
          nama: newJurusan.nama,
          kode: newJurusan.kode,
          deskripsi: newJurusan.deskripsi || "",
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST JURUSAN ERROR:", error);

    if (error?.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Nama atau kode jurusan sudah digunakan." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal menyimpan jurusan." },
      { status: 500 }
    );
  }
}

// PATCH: mengedit jurusan
export async function PATCH(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const id = String(body.id || "");
    const nama = String(body.nama || "").trim();
    const kode = String(body.kode || "").trim().toUpperCase();
    const deskripsi = String(body.deskripsi || "").trim();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID jurusan tidak valid." },
        { status: 400 }
      );
    }

    if (!nama || !kode) {
      return NextResponse.json(
        { success: false, message: "Nama dan kode jurusan wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await Jurusan.findOne({
      _id: { $ne: id },
      $or: [{ nama }, { kode }],
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "Nama atau kode jurusan sudah digunakan." },
        { status: 409 }
      );
    }

    const updated = await Jurusan.findByIdAndUpdate(
      id,
      { nama, kode, deskripsi },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Jurusan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Jurusan berhasil diperbarui.",
    });
  } catch (error: any) {
    console.error("PATCH JURUSAN ERROR:", error);

    if (error?.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Nama atau kode jurusan sudah digunakan." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui jurusan." },
      { status: 500 }
    );
  }
}

// DELETE: menghapus jurusan
export async function DELETE(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const id = String(body.id || "");

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID jurusan tidak valid." },
        { status: 400 }
      );
    }

    const jurusan = await Jurusan.findById(id);

    if (!jurusan) {
      return NextResponse.json(
        { success: false, message: "Jurusan tidak ditemukan." },
        { status: 404 }
      );
    }

    const kelasTerpakai = await Kelas.exists({ jurusanId: id });
    const siswaTerpakai = await User.exists({ jurusanId: id });

    if (kelasTerpakai || siswaTerpakai) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Jurusan tidak bisa dihapus karena masih digunakan oleh kelas atau siswa.",
        },
        { status: 409 }
      );
    }

    await Jurusan.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Jurusan berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE JURUSAN ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menghapus jurusan." },
      { status: 500 }
    );
  }
}
