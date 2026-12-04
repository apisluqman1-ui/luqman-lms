
import { Schema, models, model } from "mongoose";

const UserSchema = new Schema(
  {
    // Data utama pengguna
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["admin", "guru", "siswa", "kepsek", "kurikulum"],
      required: true,
      default: "siswa",
    },

    // Data khusus guru
    nip: {
      type: String,
      default: "",
      trim: true,
    },

    departemen: {
      type: String,
      default: "Eksakta",
      trim: true,
    },

    bebanJam: {
      type: Number,
      default: 24,
      min: 0,
    },

    // Relasi siswa dengan kelas
    kelasId: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      default: null,
    },

    // Relasi siswa dengan jurusan
    jurusanId: {
      type: Schema.Types.ObjectId,
      ref: "Jurusan",
      default: null,
    },

    // Field kelas lama milik siswa
    kelas: {
      type: String,
      default: "",
    },

    // Jenis kelamin
    jenisKelamin: {
      type: String,
      enum: ["Laki-laki", "Perempuan"],
      default: "Laki-laki",
    },

    // Status pengguna
    status: {
      type: String,
      enum: ["Aktif", "Nonaktif"],
      default: "Aktif",
    },

    // Guru dapat mengajar banyak kelas
    kelasDiajar: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Kelas",
        },
      ],
      default: [],
    },

    // Guru dapat mengajar banyak mata pelajaran
    mapelDiajar: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "MataPelajaran",
        },
      ],
      default: [],
    },

    // Penentuan wali kelas
    isWaliKelas: {
      type: Boolean,
      default: false,
    },

    // Kelas yang menjadi tanggung jawab wali kelas
    kelasWaliId: {
      type: Schema.Types.ObjectId,
      ref: "Kelas",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Mencegah model dibuat ulang saat Next.js hot reload
const User = models.User || model("User", UserSchema);

export default User;
