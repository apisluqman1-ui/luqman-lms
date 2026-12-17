
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { getGuruLogin } from "@/lib/auth-guru";

export const dynamic = "force-dynamic";

async function authorizeGuru() {
  const guru = await getGuruLogin();

  if (!guru) {
    return null;
  }

  return guru;
}

export async function GET() {
  try {
    const guru = await authorizeGuru();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Silakan login sebagai guru." },
        { status: 401 }
      );
    }

    await connectDB();

    const siswa = await User.find({ role: "siswa" })
      .select("name email nis nisn kelas status lastLogin createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const total = siswa.length;
    const aktif = siswa.filter(
      (item: any) => item.status?.toLowerCase() === "aktif"
    ).length;
    const inaktif = total - aktif;

    const awalMinggu = new Date();
    awalMinggu.setDate(awalMinggu.getDate() - 7);

    const mingguIni = await User.countDocuments({
      role: "siswa",
      createdAt: { $gte: awalMinggu },
    });

    return NextResponse.json({
      success: true,
      stats: {
        total,
        aktif,
        inaktif,
        mingguIni,
      },
      siswa: siswa.map((item: any) => ({
        _id: String(item._id),
        name: item.name || "-",
        email: item.email || "-",
        nis: item.nis || item.nisn || "",
        kelas: item.kelas || "",
        status: item.status || "Aktif",
        lastLogin: item.lastLogin || null,
      })),
    });
  } catch (error) {
    console.error("GET MANAJEMEN USER:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data siswa." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const guru = await authorizeGuru();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak." },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const nis = String(body.nis || "").trim();
    const kelas = String(body.kelas || "").trim();

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama, email, dan password minimal 6 karakter wajib diisi.",
        },
        { status: 400 }
      );
    }

    const existing = await User.findOne({ email });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "Email sudah digunakan." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "siswa",
      status: "Aktif",
      nis,
      kelas,
    });

    return NextResponse.json({
      success: true,
      message: "Siswa berhasil ditambahkan.",
    });
  } catch (error) {
    console.error("POST MANAJEMEN USER:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menambahkan siswa. Periksa field wajib pada model User.",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const guru = await authorizeGuru();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak." },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const { id, name, email, nis, kelas } = body;

    if (!id || !name || !email) {
      return NextResponse.json(
        { success: false, message: "Data siswa belum lengkap." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const duplicate = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: id },
    });

    if (duplicate) {
      return NextResponse.json(
        { success: false, message: "Email sudah digunakan akun lain." },
        { status: 409 }
      );
    }

    await User.findOneAndUpdate(
      { _id: id, role: "siswa" },
      {
        $set: {
          name: String(name).trim(),
          email: normalizedEmail,
          nis: String(nis || "").trim(),
          kelas: String(kelas || "").trim(),
        },
      },
      { new: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      message: "Data siswa berhasil diperbarui.",
    });
  } catch (error) {
    console.error("PUT MANAJEMEN USER:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui data siswa." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const guru = await authorizeGuru();

    if (!guru) {
      return NextResponse.json(
        { success: false, message: "Akses ditolak." },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();
    const status = body.status;

    if (!body.id || !["Aktif", "Nonaktif"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Data status tidak valid." },
        { status: 400 }
      );
    }

    const updated = await User.findOneAndUpdate(
      { _id: body.id, role: "siswa" },
      { $set: { status } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Status siswa berhasil diperbarui.",
    });
  } catch (error) {
    console.error("PATCH MANAJEMEN USER:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengubah status siswa." },
      { status: 500 }
    );
  }
}
