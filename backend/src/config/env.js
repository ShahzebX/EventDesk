import "dotenv/config";

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  REDIS_URL: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  REMINDER_LEAD_HOURS: Number(process.env.REMINDER_LEAD_HOURS) || 24,
};
