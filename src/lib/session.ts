import { headers } from "next/headers";
import { getAuth } from "./auth";

export async function getSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

export async function getSessionUser() {
  const session = await getSession();
  return session?.user ?? null;
}
