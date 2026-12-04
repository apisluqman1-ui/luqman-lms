
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Kelas from "@/models/Kelas";
import MataPelajaran from "@/models/MataPelajaran";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

export const runtime = "nodejs";

const departments = ["Eksakta", "Bahasa", "Sosial"];
const statuses = ["Aktif", "Nonaktif", "Cuti"];

function validObjectIds(ids: unknown) {
  return (
    Array.isArray(ids) &&
    ids.every(
      (id) =>
        typeof id === "string" &&
        mongoose.Types.ObjectId.isValid(id)
    )
  );
}

async function validateAssignments(
  kelasDiajar: string[],
  mapelDiajar: string[],
  isWaliKelas: boolean,
  kelasWaliId: string | null
) {
  const kelasValid = await Kelas.find({
    _id: { $in: kelasDiajar },
  }).select("_id");

  if (kelasValid.length !== kelasDiajar.length) {
    throw new Error("Terdapat kelas yang tidak ditemukan.");
  }

  const mapelValid = await MataPelajaran.find({
    _id: { $in: mapelDiajar },
  }).select("_id");

  if (mapelValid.length !== mapelDiajar.length) {
    throw new Error("Terdapat mata pelajaran yang tidak ditemukan.");
  }

  if (isWaliKelas) {
    if (!kelasWaliId) {
      throw new Error("Pilih kelas untuk wali kelas.");
    }

    if (!kelasDiajar.includes(kelasWaliId)) {
      throw new Error(
        "Kelas wali kelas harus termasuk dalam kelas yang diajar."
      );
    }
  }

  return {
    kelasDiajar,
    mapelDiajar,
    isWaliKelas,
    kelasWaliId: isWaliKelas ? kelasWaliId : null,
  };
}

// GET: daftar guru, kelas, dan mata pelajaran
export async function GET() {
  try {
    await connectDB();

    const [guru, totalGuru, guruAktif, totalSiswa, kelas, mapel] =
      await Promise.all([
        User.find({ role: "guru" })
          .select("-password")
          .populate("kelasDiajar", "nama tingkat")
          .populate("mapelDiajar", "nama kode tingkat")
          .populate("kelasWaliId", "nama tingkat")
          .sort({ name: 1 })
          .lean(),

        User.countDocuments({ role: "guru" }),
        User.countDocuments({ role: "guru", status: "Aktif" }),
        User.countDocuments({ role: "siswa" }),
        Kelas.find().select("nama tingkat").sort({ nama: 1 }).lean(),
        MataPelajaran.find()
          .select("nama kode tingkat")
          .sort({ nama: 1 })
          .lean(),
      ]);

    const totalJam = guru.reduce(
      (sum: number, item: any) =>
        sum + (Number(item.bebanJam) || 0),
      0
    );

    const rataJam = totalGuru
      ? Math.round(totalJam / totalGuru)
      : 0;

    const rasio = totalGuru
      ? `1:${Math.round(totalSiswa / totalGuru)}`
      : "0:0";

    return NextResponse.json({
      success: true,
      stats: {
        totalGuru,
        guruAktif,
        totalJam,
        rataJam,
        rasio,
        totalSiswa,
      },
      kelas,
      mapel,
      guru: guru.map((item: any) => ({
        id: String(item._id),
        name: item.name || "-",
        email: item.email || "-",
        nip: item.nip || "-",
        departemen: item.departemen || "Eksakta",
        bebanJam: Number(item.bebanJam) || 0,
        status: item.status || "Aktif",
        kelasDiajar: item.kelasDiajar || [],
        mapelDiajar: item.mapelDiajar || [],
        isWaliKelas: Boolean(item.isWaliKelas),
        kelasWaliId: item.kelasWaliId || null,
      })),
    });
  } catch (error) {
    console.error("GET GURU ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data guru." },
      { status: 500 }
    );
  }
}

// POST: tambah guru beserta penugasannya
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      name,
      email,
      password,
      nip,
      departemen,
      bebanJam,
      status,
      kelasDiajar = [],
      mapelDiajar = [],
      isWaliKelas = false,
      kelasWaliId = null,
    } = body;

    if (!name || !email || !password || !nip) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama, email, password, dan NIP wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { success: false, message: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    if (!departments.includes(departemen)) {
      return NextResponse.json(
        { success: false, message: "Departemen tidak valid." },
        { status: 400 }
      );
    }

    if (!statuses.includes(status || "Aktif")) {
      return NextResponse.json(
        { success: false, message: "Status tidak valid." },
        { status: 400 }
      );
    }

    if (
      !validObjectIds(kelasDiajar) ||
      !validObjectIds(mapelDiajar) ||
      (kelasWaliId && !mongoose.Types.ObjectId.isValid(kelasWaliId))
    ) {
      return NextResponse.json(
        { success: false, message: "ID kelas atau mapel tidak valid." },
        { status: 400 }
      );
    }

    const emailNormalized = String(email).trim().toLowerCase();
    const nipNormalized = String(nip).trim();

    const duplicate = await User.findOne({
      $or: [{ email: emailNormalized }, { nip: nipNormalized }],
    });

    if (duplicate) {
      return NextResponse.json(
        { success: false, message: "Email atau NIP sudah digunakan." },
        { status: 409 }
      );
    }

    const assignments = await validateAssignments(
      kelasDiajar,
      mapelDiajar,
      Boolean(isWaliKelas),
      kelasWaliId
    );

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const newGuru = await User.create({
      name: String(name).trim(),
      email: emailNormalized,
      password: hashedPassword,
      role: "guru",
      nip: nipNormalized,
      departemen,
      bebanJam: Number(bebanJam) || 0,
      status: status || "Aktif",
      ...assignments,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Guru dan penugasannya berhasil ditambahkan.",
        id: String(newGuru._id),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST GURU ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menambahkan guru.",
      },
      { status: 500 }
    );
  }
}

// PATCH: edit guru beserta penugasannya
export async function PATCH(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      id,
      name,
      email,
      nip,
      departemen,
      bebanJam,
      status,
      password,
      kelasDiajar = [],
      mapelDiajar = [],
      isWaliKelas = false,
      kelasWaliId = null,
    } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID guru tidak valid." },
        { status: 400 }
      );
    }

    if (!name || !email || !nip) {
      return NextResponse.json(
        { success: false, message: "Nama, email, dan NIP wajib diisi." },
        { status: 400 }
      );
    }

    if (!departments.includes(departemen) || !statuses.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Departemen atau status tidak valid." },
        { status: 400 }
      );
    }

    if (
      !validObjectIds(kelasDiajar) ||
      !validObjectIds(mapelDiajar) ||
      (kelasWaliId && !mongoose.Types.ObjectId.isValid(kelasWaliId))
    ) {
      return NextResponse.json(
        { success: false, message: "ID kelas atau mapel tidak valid." },
        { status: 400 }
      );
    }

    const emailNormalized = String(email).trim().toLowerCase();
    const nipNormalized = String(nip).trim();

    const duplicate = await User.findOne({
      _id: { $ne: id },
      $or: [{ email: emailNormalized }, { nip: nipNormalized }],
    });

    if (duplicate) {
      return NextResponse.json(
        { success: false, message: "Email atau NIP sudah digunakan." },
        { status: 409 }
      );
    }

    const assignments = await validateAssignments(
      kelasDiajar,
      mapelDiajar,
      Boolean(isWaliKelas),
      kelasWaliId
    );

    const update: Record<string, any> = {
      name: String(name).trim(),
      email: emailNormalized,
      nip: String(nip).trim(),
      departemen,
      bebanJam: Number(bebanJam) || 0,
      status,
      ...assignments,
    };

    if (password) {
      if (String(password).length < 6) {
        return NextResponse.json(
          { success: false, message: "Password minimal 6 karakter." },
          { status: 400 }
        );
      }

      update.password = await bcrypt.hash(String(password), 10);
    }

    const updated = await User.findOneAndUpdate(
      { _id: id, role: "guru" },
      { $set: update },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Guru tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data dan penugasan guru berhasil diperbarui.",
    });
  } catch (error) {
    console.error("PATCH GURU ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui data guru.",
      },
      { status: 500 }
    );
  }
}

// DELETE: hapus guru
export async function DELETE(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID guru tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await User.findOneAndDelete({
      _id: id,
      role: "guru",
    });

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Guru tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data guru berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE GURU ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menghapus data guru." },
      { status: 500 }
    );
  }
}
