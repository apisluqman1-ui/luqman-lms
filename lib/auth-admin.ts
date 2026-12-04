import { cookies } from "next/headers";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function getAdminLogin() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("lms_token")?.value;

    if (!token) {
      console.log("AUTH ADMIN: Cookie tidak ditemukan");
      return null;
    }

    const [payloadPart, signaturePart] = token.split(".");

    if (!payloadPart || !signaturePart) {
      console.log("AUTH ADMIN: Format token salah");
      return null;
    }

    const secret = process.env.AUTH_SECRET;

    if (!secret) {
      throw new Error("AUTH_SECRET belum diatur di .env.local");
    }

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
      console.log("AUTH ADMIN: Signature tidak cocok");
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    );

    if (
      payload.role !== "admin" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      !payload.sub
    ) {
      console.log("AUTH ADMIN: Sesi tidak valid");
      return null;
    }

    await connectDB();

    const admin = await User.findById(payload.sub)
      .select("-password")
      .lean();

    if (!admin || admin.role !== "admin") {
      console.log("AUTH ADMIN: Admin tidak ditemukan");
      return null;
    }

    return admin;
  } catch (error) {
    console.error("ERROR AUTH ADMIN:", error);
    return null;
  }
}