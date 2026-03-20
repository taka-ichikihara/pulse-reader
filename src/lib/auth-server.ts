import { headers } from "next/headers";
import { auth } from "./auth";

/** Retorna a sessão e usuário autenticado a partir dos cookies (Server Components / API routes) */
export async function getServerSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

/** Retorna apenas o usuário ou null */
export async function getServerUser() {
  const session = await getServerSession();
  return session?.user ?? null;
}
