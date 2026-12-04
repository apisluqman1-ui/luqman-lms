
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { getGuruLogin } from "@/lib/auth-guru";
import Tugas from "@/models/tugas";

export const dynamic = "force-dynamic";

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const guru = await getGuruLogin();

    if (!guru) {
      return jsonError("Silakan login sebagai guru.", 401);
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError("ID tugas tidak valid.", 400);
    }

    const tugas = await Tugas.findOne({
      _id: id,
      guruId: guru._id,
    });

    if (!tugas) {
      return jsonError(
        "Tugas tidak ditemukan atau bukan milik akun kamu.",
        404
      );
    }

    await Tugas.deleteOne({ _id: tugas._id });

    return NextResponse.json({
      success: true,
      message: "Tugas berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menghapus tugas.",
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
