import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { isLocked, recordFailure, resetFailures } from "@/lib/security";

const base = toNextJsHandler(auth.handler);

export async function GET(req: Request) {
  return base.GET(req);
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const isSignin = url.pathname.endsWith("/sign-in/email");
  let email: string | undefined;
  if (isSignin) {
    try {
      const body = await req.clone().json();
      if (body && typeof body.email === "string") email = body.email.trim().toLowerCase();
    } catch {
      /* malformed body — let better-auth handle it */
    }
    if (email) {
      try {
        const lock = await isLocked(email);
        if (lock.locked) {
          return Response.json(
            { code: "ACCOUNT_LOCKED", message: "Too many failed attempts. Try again in 15 minutes." },
            { status: 423 },
          );
        }
      } catch (err) {
        console.error("[auth] lock check failed", err);
      }
    }
  }
  const res = await base.POST(req);
  if (isSignin && email) {
    try {
      if (res.ok) await resetFailures(email);
      else await recordFailure(email);
    } catch (err) {
      console.error("[auth] failure bookkeeping failed", err);
    }
  }
  return res;
}
