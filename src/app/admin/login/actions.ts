"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, createSession, verifyCredentials } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/security/request";

export type LoginState = { error: string | null };

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(200) });
const INVALID = "That email and password combination is not recognised.";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: INVALID };
  const h = await headers();
  const allowedIp = await rateLimit("login-ip", clientIp(h), 20, 900);
  const allowedAccount = await rateLimit("login-account", parsed.data.email.toLowerCase(), 8, 900);
  if (!allowedIp || !allowedAccount) return { error: "Too many sign-in attempts. Please wait 15 minutes." };

  const user = await verifyCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    await audit(null, "auth.login_failed", "user", null, { email: parsed.data.email.toLowerCase() });
    return { error: INVALID };
  }
  await createSession(user.id, h.get("user-agent"));
  await audit(user, "auth.login", "user", user.id);
  redirect("/admin");
}
