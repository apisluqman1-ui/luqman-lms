
import { Schema, models, model } from "mongoose";

const TugasSchema = new Schema(
  {
    judul: {
      type: String,
      required: true,
      trim: true,
    },
    deskripsi: {
      type: String,
      default: "",
      trim: true,
    },
    mapelId: {
      type: Schema.Types.ObjectId,
      ref: "MataPelajaran",
      required: true,
    },
    kelasId: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      required: true,
    },
    guruId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tanggalDeadline: {
      type: Date,
      required: true,
    },
    lampiranUrl: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Aktif", "Selesai"],
      default: "Aktif",
    },
  },
  { timestamps: true }
);

TugasSchema.index({ guruId: 1, createdAt: -1 });
TugasSchema.index({ kelasId: 1, tanggalDeadline: 1 });

const Tugas = models.Tugas || model("Tugas", TugasSchema);

export default Tugas;
