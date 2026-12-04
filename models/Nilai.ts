
import { Schema, models, model } from "mongoose";

const NilaiSchema = new Schema(
  {
    guruId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    siswaId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    kelasId: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      required: true,
    },
    mapelId: {
      type: Schema.Types.ObjectId,
      ref: "MataPelajaran",
      required: true,
    },
    tugas: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    kuis: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    ujianTengah: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    judulKuis: {
      type: String,
      default: "",
    },
    tanggalKuis: {
      type: Date,
      default: Date.now,
    },
    catatan: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

const Nilai = models.Nilai || model("Nilai", NilaiSchema);

export default Nilai;
