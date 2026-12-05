import { sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  const dbOk = await db
    .execute(sql`select 1`)
    .then(() => true)
    .catch(() => false);

  res.json({ status: "ok", db: dbOk });
});
