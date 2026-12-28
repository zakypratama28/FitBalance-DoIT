import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export function isGoogleCalendarConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is not set");
  }

  const trustedOrigins = [
    baseURL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ];

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    // Aplikasi Android memakai header Authorization: Bearer <token>.
    plugins: [bearer()],
    user: {
      deleteUser: {
        enabled: true,
      },
    },
    // Google hanya untuk menautkan kalender dari akun yang sudah masuk, bukan untuk daftar/masuk.
    socialProviders: isGoogleCalendarConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            accessType: "offline",
            prompt: "consent",
          },
        }
      : undefined,
    account: {
      // Token OAuth disimpan terenkripsi di database, tidak pernah di browser atau log.
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        // Pengguna email/password boleh menautkan akun Google dengan email berbeda.
        allowDifferentEmails: true,
        // Hanya lewat tombol "Hubungkan" (linkSocial) yang sedang login, bukan saat masuk.
        disableImplicitLinking: true,
      },
    },
    rateLimit: {
      // Aktif di produksi; test dan dev lokal tidak terkena batas 3 percobaan/10 detik.
      enabled: process.env.NODE_ENV === "production",
      window: 60,
      max: 30,
    },
    trustedOrigins,
  });
}

type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { auth?: Auth };

export function getAuth(): Auth {
  globalForAuth.auth ??= createAuth();
  return globalForAuth.auth;
}
