
import { Schema, models, model } from "mongoose";

const MateriSchema = new Schema(
  {
    judul: {
      type: String,
      required: true,
      trim: true,
    },

    topik: {
      type: String,
      default: "",
      trim: true,
    },

    mapelId: {
      type: Schema.Types.ObjectId,
      ref: "MataPelajaran",
      required: true,
    },

    tipe: {
      type: String,
      enum: ["PDF", "Video", "Dokumen", "Modul Interaktif"],
      required: true,
      default: "PDF",
    },

    ukuran: {
      type: String,
      default: "-",
    },

    fileUrl: {
      type: String,
      default: "",
      trim: true,
    },

    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

MateriSchema.index({ uploadedBy: 1, createdAt: -1 });
MateriSchema.index({ mapelId: 1, createdAt: -1 });

const Materi = models.Materi || model("Materi", MateriSchema);

export default Materi;
