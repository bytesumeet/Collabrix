import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres/neon-http";

const db = drizzle(Bun.env.DATABASE_URL!);
