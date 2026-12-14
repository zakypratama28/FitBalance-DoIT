import { headers } from "next/headers";
import { getAuth } from "./auth";

export async function getSession() {
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}

export async function getSessionUser() {
  const session = await getSession();
  return session?.user ?? null;
}

export async function getRequestUser(request: Request) {
  const session = await getAuth().api.getSession({
    headers: request.headers,
  });
  return session?.user ?? null;
}
