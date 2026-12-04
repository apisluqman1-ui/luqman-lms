
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Tugas from "@/models/tugas";

export const runtime = "nodejs";

// GET: mengambil data tugas
export async function GET() {
  try {
    await connectDB();

    const assignments = await Tugas.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const allAssignments = await Tugas.find()
      .select("submittedCount totalStudents status")
      .lean();

    const totalAssignments = allAssignments.length;

    const activeAssignments = allAssignments.filter(
      (item: any) => item.status === "Aktif"
    ).length;

    const totalSubmitted = allAssignments.reduce(
      (sum: number, item: any) =>
        sum + (item.submittedCount || 0),
      0
    );

    const totalExpected = allAssignments.reduce(
      (sum: number, item: any) =>
        sum + (item.totalStudents || 0),
      0
    );

    const submissionHealth =
      totalExpected > 0
        ? (totalSubmitted / totalExpected) * 100
        : 0;

    const averageRate =
      allAssignments.length > 0
        ? allAssignments.reduce((sum: number, item: any) => {
            const total = item.totalStudents || 0;
            const submitted = item.submittedCount || 0;

            return sum + (total > 0 ? (submitted / total) * 100 : 0);
          }, 0) / allAssignments.length
        : 0;

    const recentAssignments = assignments.map((item: any) => ({
      id: String(item._id),
      title: item.title || "-",
      teacherName: item.teacherName || "-",
      teacherSubject: item.teacherSubject || "",
      courseName: item.courseName || "-",
      grade: item.grade || "",
      deadline: item.deadline
        ? new Date(item.deadline).toISOString()
        : null,
      submittedCount: item.submittedCount || 0,
      totalStudents: item.totalStudents || 0,
      status: item.status || "Aktif",
      instructions: item.instructions || "",
      attachments: item.attachments || [],
    }));

    return NextResponse.json({
      success: true,
      stats: {
        totalAssignments,
        activeAssignments,
        submissionHealth,
        averageRate,
        totalSubmitted,
        totalExpected,
      },
      recentAssignments,
    });
  } catch (error) {
    console.error("GET TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data tugas.",
      },
      { status: 500 }
    );
  }
}

// POST: menambahkan tugas
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      title,
      teacherName,
      teacherSubject,
      courseName,
      grade,
      deadline,
      totalStudents,
      instructions,
      attachments,
    } = body;

    if (!title || !teacherName || !courseName || !deadline) {
      return NextResponse.json(
        {
          success: false,
          message: "Judul, nama guru, mata pelajaran, dan deadline wajib diisi.",
        },
        { status: 400 }
      );
    }

    const match = String(deadline).match(
      /^(\d{4})-(\d{2})-(\d{2})$/
    );

    if (!match) {
      return NextResponse.json(
        {
          success: false,
          message: "Format tanggal deadline tidak valid.",
        },
        { status: 400 }
      );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const parsedDeadline = new Date(
      year,
      month - 1,
      day,
      23,
      59,
      0
    );

    if (
      parsedDeadline.getFullYear() !== year ||
      parsedDeadline.getMonth() !== month - 1 ||
      parsedDeadline.getDate() !== day
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Tanggal deadline tidak valid.",
        },
        { status: 400 }
      );
    }

    const parsedTotal = Number(totalStudents || 0);

    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Jumlah siswa tidak valid.",
        },
        { status: 400 }
      );
    }

    const newAssignment = await Tugas.create({
      title: String(title).trim(),
      teacherName: String(teacherName).trim(),
      teacherSubject: String(teacherSubject || "").trim(),
      courseName: String(courseName).trim(),
      grade: String(grade || "").trim(),
      deadline: parsedDeadline,
      submittedCount: 0,
      totalStudents: parsedTotal,
      status: "Aktif",
      instructions: String(instructions || "").trim(),
      attachments: Array.isArray(attachments) ? attachments : [],
    });

    return NextResponse.json(
      {
        success: true,
        message: "Tugas berhasil ditambahkan.",
        assignment: {
          id: String(newAssignment._id),
          title: newAssignment.title,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan tugas.",
      },
      { status: 500 }
    );
  }
}
