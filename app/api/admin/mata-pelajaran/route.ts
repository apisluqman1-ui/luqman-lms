
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import MataPelajaran from "@/models/MataPelajaran";

// GET: Mengambil seluruh data mata pelajaran
export async function GET() {
  try {
    await connectDB();

    const data = await MataPelajaran.find()
      .sort({ nama: 1 })
      .lean();

    const mataPelajaran = data.map((item: any) => ({
      id: item._id.toString(),
      nama: item.nama,
      kode: item.kode,
      tingkat: item.tingkat || [],
    }));

    return NextResponse.json({
      success: true,
      mataPelajaran,
    });
  } catch (error) {
    console.error("GET MATA PELAJARAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data mata pelajaran.",
      },
      { status: 500 }
    );
  }
}

// POST: Menambahkan mata pelajaran baru
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { nama, kode, tingkat } = body;

    if (
      !nama?.trim() ||
      !kode?.trim() ||
      !Array.isArray(tingkat) ||
      tingkat.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama, kode, dan tingkat kelas wajib diisi.",
        },
        { status: 400 }
      );
    }

    const kodeUpper = kode.trim().toUpperCase();

    const existing = await MataPelajaran.findOne({
      kode: kodeUpper,
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Kode mata pelajaran sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const mataPelajaran = await MataPelajaran.create({
      nama: nama.trim(),
      kode: kodeUpper,
      tingkat,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Mata pelajaran berhasil ditambahkan.",
        mataPelajaran: {
          id: mataPelajaran._id.toString(),
          nama: mataPelajaran.nama,
          kode: mataPelajaran.kode,
          tingkat: mataPelajaran.tingkat,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST MATA PELAJARAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menambahkan mata pelajaran.",
      },
      { status: 500 }
    );
  }
}

// PATCH: Mengedit mata pelajaran
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { id, nama, kode, tingkat } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "ID mata pelajaran tidak valid.",
        },
        { status: 400 }
      );
    }

    if (
      !nama?.trim() ||
      !kode?.trim() ||
      !Array.isArray(tingkat) ||
      tingkat.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama, kode, dan tingkat kelas wajib diisi.",
        },
        { status: 400 }
      );
    }

    const kodeUpper = kode.trim().toUpperCase();

    const existingCode = await MataPelajaran.findOne({
      kode: kodeUpper,
      _id: { $ne: id },
    });

    if (existingCode) {
      return NextResponse.json(
        {
          success: false,
          message: "Kode mata pelajaran sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const updated = await MataPelajaran.findByIdAndUpdate(
      id,
      {
        nama: nama.trim(),
        kode: kodeUpper,
        tingkat,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          message: "Mata pelajaran tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata pelajaran berhasil diperbarui.",
      mataPelajaran: {
        id: updated._id.toString(),
        nama: updated.nama,
        kode: updated.kode,
        tingkat: updated.tingkat,
      },
    });
  } catch (error) {
    console.error("PATCH MATA PELAJARAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal memperbarui mata pelajaran.",
      },
      { status: 500 }
    );
  }
}

// DELETE: Menghapus mata pelajaran
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { id } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "ID mata pelajaran tidak valid.",
        },
        { status: 400 }
      );
    }

    const deleted = await MataPelajaran.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          message: "Mata pelajaran tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata pelajaran berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE MATA PELAJARAN ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menghapus mata pelajaran.",
      },
      { status: 500 }
    );
  }
}
