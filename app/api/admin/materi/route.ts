
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Materi from "@/models/Materi";

export async function GET() {
  try {
    await connectDB();

    const materi = await Materi.find().sort({ createdAt: -1 }).lean();

    const totalSize = materi.reduce(
      (total: number, item: any) => total + (item.sizeMB || 0),
      0
    );

    const typeDistribution = {
      PDF: materi.filter((item: any) => item.type === "PDF").length,
      Video: materi.filter((item: any) => item.type === "Video").length,
      Interaktif: materi.filter((item: any) => item.type === "Interaktif").length,
      Lainnya: materi.filter((item: any) => item.type === "Lainnya").length,
    };

    return NextResponse.json({
      success: true,
      materi: materi.map((item: any) => ({
        ...item,
        id: item._id.toString(),
      })),
      stats: {
        totalMateri: materi.length,
        totalSizeMB: totalSize,
        typeDistribution,
      },
    });
  } catch (error) {
    console.error("GET MATERI ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil data materi" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      title,
      fileName,
      category,
      subject,
      className,
      type,
      sizeMB,
      fileUrl,
    } = body;

    if (!title || !fileName || !category) {
      return NextResponse.json(
        { success: false, message: "Judul, nama file, dan kategori wajib diisi" },
        { status: 400 }
      );
    }

    const materiBaru = await Materi.create({
      title,
      fileName,
      category,
      subject: subject || "",
      className: className || "",
      type: type || "PDF",
      sizeMB: Number(sizeMB) || 0,
      fileUrl: fileUrl || "",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Materi berhasil ditambahkan",
        materi: {
          ...materiBaru.toObject(),
          id: materiBaru._id.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST MATERI ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menambahkan materi" },
      { status: 500 }
    );
  }
}
