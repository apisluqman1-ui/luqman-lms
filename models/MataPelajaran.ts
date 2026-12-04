
import { Schema, models, model } from "mongoose";

const MataPelajaranSchema = new Schema(
  {
    nama: {
      type: String,
      required: true,
      trim: true,
    },
    kode: {
      type: String,
      default: "",
      trim: true,
    },
    kategori: {
      type: String,
      enum: ["Wajib", "Pilihan"],
      default: "Wajib",
    },
    warna: {
      type: String,
      enum: ["hijau", "biru", "merah"],
      default: "hijau",
    },
    kurikulumTerpenuhi: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalKurikulum: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const MataPelajaran =
  models.MataPelajaran ||
  model("MataPelajaran", MataPelajaranSchema);

export default MataPelajaran;
