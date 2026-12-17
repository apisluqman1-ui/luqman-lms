import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI belum didefinisikan di .env.local");
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

global.mongooseCache = cached;

export async function connectDB() {
  if (cached.conn) {
    console.log("MongoDB: menggunakan koneksi yang sudah tersedia");
    return cached.conn;
  }

  if (!cached.promise) {
    console.log("MongoDB: mencoba menghubungkan database...");

    cached.promise = mongoose.connect(MONGODB_URI!, {
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;
    console.log("MongoDB: berhasil terhubung");
  } catch (error) {
    cached.promise = null;
    console.error("MongoDB: koneksi gagal", error);
    throw error;
  }

  return cached.conn;
}