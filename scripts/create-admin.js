
require("dotenv").config({ path: ".env.local" });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function createAdmin() {
  try {
    // Periksa koneksi MongoDB
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI tidak ditemukan di .env.local");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Berhasil terhubung ke MongoDB.");

    // Schema user sesuai models/User.ts
    const UserSchema = new mongoose.Schema({
      name: String,
      email: {
        type: String,
        unique: true,
        lowercase: true,
      },
      password: String,
      role: {
        type: String,
        enum: ["admin", "guru", "siswa", "kepsek", "kurikulum"],
      },
    });

    const User =
      mongoose.models.User ||
      mongoose.model("User", UserSchema);

    // Data akun admin
    const name = "Administrator";
    const email = "admin12@lms.com";
    const password = "Admin123!";

    // Periksa apakah akun sudah ada
    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Akun admin sudah tersedia.");
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Simpan akun admin
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("================================");
    console.log("AKUN ADMIN BERHASIL DIBUAT");
    console.log("Email    :", email);
    console.log("Password :", password);
    console.log("Role     : admin");
    console.log("================================");

  } catch (error) {
    console.error("Gagal membuat akun admin:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
