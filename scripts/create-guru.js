
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

async function createGuru() {
  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI tidak ditemukan di .env.local");
    }

    const name = "Budi Santoso";
    const email = "budi@gmail.com";
    const password = "guru123";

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
        })
      );

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      if (existingUser.role !== "guru") {
        console.log("\nGAGAL: Email sudah digunakan akun dengan role lain.");
        return;
      }

      console.log("\nAKUN GURU SUDAH TERDAFTAR");
      console.log("Nama  :", existingUser.name);
      console.log("Email :", existingUser.email);
      console.log("Role  :", existingUser.role);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const guru = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "guru",
      status: "Aktif",
    });

    console.log("\n====================================");
    console.log("       AKUN GURU BERHASIL DIBUAT");
    console.log("====================================");
    console.log("Nama     :", guru.name);
    console.log("Email    :", guru.email);
    console.log("Role     :", guru.role);
    console.log("Status   : BERHASIL");
    console.log("====================================");
    console.log("Password :", password);
    console.log("Simpan password ini dengan aman.");
  } catch (error) {
    console.error("\nGAGAL MEMBUAT AKUN GURU:");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createGuru();
