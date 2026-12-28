import { afterEach, describe, expect, it } from "vitest";
import { adminEmails, isAdminEmail } from "./admin";

const original = process.env.ADMIN_EMAILS;

afterEach(() => {
  if (original === undefined) {
    delete process.env.ADMIN_EMAILS;
  } else {
    process.env.ADMIN_EMAILS = original;
  }
});

describe("admin email", () => {
  it("kosong berarti tidak ada admin", () => {
    delete process.env.ADMIN_EMAILS;
    expect(adminEmails()).toEqual([]);
    expect(isAdminEmail("admin@example.com")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
  });

  it("mencocokkan daftar email tanpa peka huruf besar dan spasi", () => {
    process.env.ADMIN_EMAILS = " Admin@Example.com , kedua@example.com ";
    expect(adminEmails()).toEqual(["admin@example.com", "kedua@example.com"]);
    expect(isAdminEmail("admin@example.com")).toBe(true);
    expect(isAdminEmail("ADMIN@EXAMPLE.COM")).toBe(true);
    expect(isAdminEmail("kedua@example.com")).toBe(true);
    expect(isAdminEmail("orang@example.com")).toBe(false);
  });
});
