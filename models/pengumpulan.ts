
import { Schema, models, model } from "mongoose";

const PengumpulanSchema = new Schema(
  {
    tugasId: {
      type: Schema.Types.ObjectId,
      ref: "Tugas",
      required: true,
    },
    siswaId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fileUrl: {
      type: String,
      default: "",
    },
    namaFile: {
      type: String,
      default: "",
    },
    ukuranFile: {
      type: String,
      default: "",
    },
    catatan: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Dikumpulkan", "Dinilai", "Terlambat"],
      default: "Dikumpulkan",
    },
    nilai: {
      type: Number,
      default: null,
    },
    dikumpulkanPada: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

PengumpulanSchema.index(
  { tugasId: 1, siswaId: 1 },
  { unique: true }
);

const Pengumpulan =
  models.Pengumpulan || model("Pengumpulan", PengumpulanSchema);

export default Pengumpulan;
