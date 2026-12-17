
import { cookies } from "next/headers";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function getSiswaLogin() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("lms_token")?.value;

    if (!token) return null;

    const [payloadPart, signaturePart] = token.split(".");
    if (!payloadPart || !signaturePart) return null;

    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      throw new Error("AUTH_SECRET belum diatur di .env.local");
    }

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payloadPart)
      .digest("base64url");

    const actual = Buffer.from(signaturePart);
    const expected = Buffer.from(expectedSignature);

    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    );

    if (
      payload.role !== "siswa" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      !payload.sub
    ) {
      return null;
    }

    await connectDB();

    const siswa = await User.findById(payload.sub)
      .select("-password")
      .lean();

    if (!siswa || siswa.role !== "siswa" || siswa.status !== "Aktif") {
      return null;
    }

    return siswa;
  } catch (error) {
    console.error("ERROR GET SISWA LOGIN:", error);
    return null;
  }
}
