
import { cookies } from "next/headers";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function getGuruLogin() {
  try {
    // Ambil cookie login
    const cookieStore = await cookies();
    const token = cookieStore.get("lms_token")?.value;

    if (!token) {
      console.log("AUTH GURU: Cookie lms_token tidak ditemukan");
      return null;
    }

    // Pisahkan payload dan signature
    const [payloadPart, signaturePart] = token.split(".");

    if (!payloadPart || !signaturePart) {
      console.log("AUTH GURU: Format token tidak valid");
      return null;
    }

    // Ambil secret
    const secret = process.env.AUTH_SECRET;

    if (!secret) {
      throw new Error("AUTH_SECRET belum diatur di .env.local");
    }

    // Verifikasi signature
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payloadPart)
      .digest("base64url");

    const signatureBuffer = Buffer.from(signaturePart);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      console.log("AUTH GURU: Signature token tidak cocok");
      return null;
    }

    // Baca payload
    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    );

    // Periksa role dan waktu kedaluwarsa (dalam detik)
    if (
      payload.role !== "guru" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      !payload.sub
    ) {
      console.log("AUTH GURU: Role atau masa berlaku token tidak valid");
      return null;
    }

    // Hubungkan database
    await connectDB();

    // Cari guru berdasarkan ID
    const guru = await User.findById(payload.sub)
      .select("-password")
      .lean();

    if (!guru || guru.role !== "guru") {
      console.log("AUTH GURU: Data guru tidak ditemukan");
      return null;
    }

    return guru;
  } catch (error) {
    console.error("ERROR GET GURU LOGIN:", error);
    return null;
  }
}
