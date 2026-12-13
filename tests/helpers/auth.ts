import { randomUUID } from "node:crypto";
import "./db";
import { getAuth } from "@/lib/auth";

export const TEST_PASSWORD = "rahasia-uji-123";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const TEST_BASE_URL = baseURL;

export function cookieHeader(response: Response) {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

export function authFetch(path: string, init: RequestInit = {}) {
  return getAuth().handler(
    new Request(`${baseURL}/api/auth${path}`, init),
  );
}

export async function signUpTestUser(name = "Pengguna Uji") {
  const email = `uji-${randomUUID()}@example.com`;
  const response = await authFetch("/sign-up/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: baseURL,
    },
    body: JSON.stringify({ name, email, password: TEST_PASSWORD }),
  });

  if (!response.ok) {
    throw new Error(
      `sign-up gagal (${response.status}): ${await response.text()}`,
    );
  }

  const data = (await response.json()) as { user: { id: string } };

  return {
    userId: data.user.id,
    email,
    password: TEST_PASSWORD,
    cookie: cookieHeader(response),
    response,
  };
}

export async function signInTestUser(email: string) {
  const response = await authFetch("/sign-in/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: baseURL,
    },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });

  if (!response.ok) {
    throw new Error(
      `sign-in gagal (${response.status}): ${await response.text()}`,
    );
  }

  return { cookie: cookieHeader(response) };
}

export async function getSessionFromCookie(cookie: string) {
  const response = await authFetch("/get-session", {
    headers: { cookie },
  });

  return response.json();
}
