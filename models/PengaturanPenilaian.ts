
import { Schema, models, model } from "mongoose";

const PengaturanPenilaianSchema = new Schema(
  {
    key: { type: String, unique: true, default: "default" },
    activePeriod: {
      type: String,
      default: "Semester Ganjil 2023/2024",
    },
    gradeScales: {
      type: [
        {
          grade: String,
          min: Number,
          max: Number,
        },
      ],
      default: [
        { grade: "A", min: 90, max: 100 },
        { grade: "B", min: 80, max: 89 },
        { grade: "C", min: 70, max: 79 },
        { grade: "D", min: 0, max: 69 },
      ],
    },
    periods: {
      type: [String],
      default: [
        "Semester Ganjil 2023/2024",
        "Semester Genap 2023/2024",
        "Semester Ganjil 2024/2025",
      ],
    },
  },
  { timestamps: true }
);

const PengaturanPenilaian =
  models.PengaturanPenilaian ||
  model("PengaturanPenilaian", PengaturanPenilaianSchema);

export default PengaturanPenilaian;
