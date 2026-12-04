
import mongoose, { Schema, models, model } from "mongoose";

const PenilaianSchema = new Schema(
  {
    studentName: { type: String, required: true, trim: true },
    nis: { type: String, default: "", trim: true },
    className: { type: String, default: "", trim: true },
    subject: { type: String, required: true, trim: true },
    assessmentName: { type: String, required: true, trim: true },
    assessmentType: {
      type: String,
      enum: ["Kuis", "Ujian", "Praktik", "Tugas"],
      default: "Ujian",
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["Published", "Reviewing"],
      default: "Published",
    },
    period: { type: String, default: "Semester Ganjil 2023/2024" },
  },
  { timestamps: true }
);

const Penilaian =
  models.Penilaian || model("Penilaian", PenilaianSchema);

export default Penilaian;
