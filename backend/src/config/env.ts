const PORT = Number(process.env.PORT) || 3000;
const DATABASE_URL = String(process.env.DATABASE_URL);
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}
export { PORT, DATABASE_URL };
