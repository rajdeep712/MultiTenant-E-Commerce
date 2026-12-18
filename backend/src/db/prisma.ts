import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/index.js";

declare global {
  var prisma: PrismaClient | undefined;
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

if (process.env.TRACE_DB_QUERIES === "true") {
  const proto = pg.Client.prototype as unknown as {
    query: (...args: unknown[]) => unknown;
  };
  const originalQuery = proto.query;
  proto.query = function (this: pg.Client, ...args: unknown[]) {
    const first = args[0];
    const text =
      typeof first === "string"
        ? first
        : first && typeof first === "object" && "text" in first
          ? String((first as { text?: unknown }).text ?? "")
          : "";
    const started = Date.now();
    const log = () =>
      console.log(
        `[DB] ${new Date().toISOString()} ${Date.now() - started}ms ${text.replace(/\s+/g, " ").slice(0, 300)}`,
      );
    const result = originalQuery.apply(this, args);
    if (result && typeof (result as Promise<unknown>).then === "function") {
      return (result as Promise<unknown>).then(
        (value) => {
          log();
          return value;
        },
        (error) => {
          log();
          throw error;
        },
      );
    }
    log();
    return result;
  };
}

const prisma = global.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

export default prisma;
