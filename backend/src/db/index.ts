import { drizzle } from "drizzle-orm/neon-http";
import { DATABASE_URL } from "../config/env";
import * as schema from "./schema/user.schema";

export const db = drizzle(DATABASE_URL);

export async function connectDB() {
  try {
    await db.execute("SELECT 1");

    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}
