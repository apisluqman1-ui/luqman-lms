
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import Kelas from "@/models/Kelas";
import Penilaian from "@/models/Penilaian";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();

  try {
    await connectDB();

    const [
      totalStudents,
      totalTeachers,
      assessmentCount,
      students,
      classes,
      assessments,
    ] = await Promise.all([
      User.countDocuments({ role: "siswa" }),
      User.countDocuments({ role: "guru" }),
      Penilaian.countDocuments(),
      User.find({ role: "siswa" })
        .select("kelas kelasId")
        .lean(),
      Kelas.find().lean(),
      Penilaian.find().lean(),
    ]);

    const departments = classes.map((kelas: any) => {
      const studentsInClass = students.filter(
        (student: any) =>
          String(student.kelasId || "") === String(kelas._id)
      );

      const studentIds = studentsInClass.map((student: any) =>
        String(student._id)
      );

      const classAssessments = assessments.filter((assessment: any) => {
        const studentId = String(
          assessment.siswaId || assessment.userId || ""
        );

        return studentIds.includes(studentId);
      });

      const scores = classAssessments
        .map((assessment: any) =>
          Number(assessment.nilai ?? assessment.score)
        )
        .filter(
          (score: number) =>
            Number.isFinite(score) && score >= 0
        );

      const averageScore =
        scores.length > 0
          ? scores.reduce(
              (total: number, score: number) => total + score,
              0
            ) / scores.length
          : 0;

      const assessedStudents = new Set(
        classAssessments.map((assessment: any) =>
          String(assessment.siswaId || assessment.userId || "")
        )
      ).size;

      const completionRate =
        studentsInClass.length > 0
          ? Math.round(
              (assessedStudents / studentsInClass.length) * 100
            )
          : 0;

      return {
        name:
          kelas.namaKelas ||
          kelas.nama ||
          kelas.name ||
          "Kelas",
        enrollments: studentsInClass.length,
        completionRate,
        averageScore: Number(averageScore.toFixed(2)),
        status:
          completionRate >= 80
            ? "On Track"
            : completionRate > 0
              ? "In Progress"
              : "Needs Attention",
      };
    });

    const allScores = assessments
      .map((assessment: any) =>
        Number(assessment.nilai ?? assessment.score)
      )
      .filter(
        (score: number) =>
          Number.isFinite(score) && score >= 0
      );

    const averageScore =
      allScores.length > 0
        ? allScores.reduce(
            (total: number, score: number) => total + score,
            0
          ) / allScores.length
        : 0;

    const overallCompletion =
      totalStudents > 0
        ? Math.round(
            (new Set(
              assessments.map((assessment: any) =>
                String(
                  assessment.siswaId ||
                  assessment.userId ||
                  ""
                )
              )
            ).size /
              totalStudents) *
              100
          )
        : 0;

    return NextResponse.json({
      success: true,

      system: {
        database: "Connected",
        responseTime: Date.now() - startTime,
      },

      engagement: {
        totalStudents,
        totalTeachers,
        assessmentCount,
      },

      academic: {
        totalStudents,
        completionRate: overallCompletion,
        averageScore: Number(averageScore.toFixed(2)),
        departments,
      },

      logs: [
        {
          title: "Database connected",
          detail: "MongoDB connection successful",
          time: new Date().toLocaleString("id-ID"),
          type: "success",
        },
        {
          title: "Report generated",
          detail: "Academic report data loaded",
          time: new Date().toLocaleString("id-ID"),
          type: "info",
        },
      ],
    });
  } catch (error) {
    console.error("LAPORAN API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data laporan",
      },
      { status: 500 }
    );
  }
}
