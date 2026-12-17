
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

async function createSiswa() {
  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI tidak ditemukan di .env.local");
    }

    const name = "Ahmad Fauzi Ramadhan";
    const email = "ahmad@gmail.com";
    const password = "Siswa123";

    await mongoose.connect(MONGODB_URI);

    const User =
      mongoose.models.User ||
      mongoose.model(
        "User",
        new mongoose.Schema({
          name: String,
          email: String,
          password: { type: String, select: false },
          role: String,
          status: String,
          kelas: String,
          jenisKelamin: String,
        })
      );

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      if (existingUser.role !== "siswa") {
        console.log("\nGAGAL: Email sudah digunakan akun dengan role lain.");
        return;
      }

      console.log("\nAKUN SISWA SUDAH TERDAFTAR");
      console.log("Nama  :", existingUser.name);
      console.log("Email :", existingUser.email);
      console.log("Role  :", existingUser.role);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const siswa = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "siswa",
      status: "Aktif",
      kelas: "X PPLG 1",
      jenisKelamin: "Laki-laki",
    });

    console.log("\n====================================");
    console.log("      AKUN SISWA BERHASIL DIBUAT");
    console.log("====================================");
    console.log("Nama     :", siswa.name);
    console.log("Email    :", siswa.email);
    console.log("Role     :", siswa.role);
    console.log("Kelas    :", siswa.kelas);
    console.log("Status   : BERHASIL");
    console.log("====================================");
    console.log("Password :", password);
    console.log("Simpan password ini dengan aman.");
  } catch (error) {
    console.error("\nGAGAL MEMBUAT AKUN SISWA:");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createSiswa();
