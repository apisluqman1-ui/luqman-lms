
import { Schema, models, model } from "mongoose";

const KelasSchema = new Schema(
  {
    nama: {
      type: String,
      required: true,
      trim: true,
    },

    tingkat: {
      type: String,
      enum: ["X", "XI", "XII"],
      required: true,
    },

    jurusanId: {
      type: Schema.Types.ObjectId,
      ref: "Jurusan",
      required: true,
    },
  },
  { timestamps: true }
);

KelasSchema.index(
  { nama: 1, jurusanId: 1 },
  { unique: true }
);

const Kelas = models.Kelas || model("Kelas", KelasSchema);

export default Kelas;
