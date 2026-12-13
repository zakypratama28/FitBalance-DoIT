import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { hasDatabase } from "../helpers/db";

describe.skipIf(!hasDatabase)("GET /api/health", () => {
  it("melaporkan database siap", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok", db: "ok" });
  });
});
