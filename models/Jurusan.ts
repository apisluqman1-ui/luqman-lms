
import { Schema, models, model } from "mongoose";

const JurusanSchema = new Schema(
  {
    nama: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    kode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    deskripsi: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Jurusan =
  models.Jurusan || model("Jurusan", JurusanSchema);

export default Jurusan;
