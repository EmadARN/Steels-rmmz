import { panelsEnabled } from "@/lib/panels";
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { isLocked, recordFailure, resetFailures } from "@/lib/security";

const base = toNextJsHandler(auth.handler);

export async function GET(req: Request) {
  if (!panelsEnabled()) return new Response(null, { status: 404 });
  return base.GET(req);
}

export async function POST(req: Request) {
  if (!panelsEnabled()) return new Response(null, { status: 404 });
  const url = new URL(req.url);
  const isSignin = url.pathname.endsWith("/sign-in/email");
  let email: string | undefined;
  let authRequest = req;
  if (isSignin && req.body) {
    let payload: ArrayBuffer;
    try {
      payload = await req.arrayBuffer();
    } catch {
      return Response.json({ code: "BAD_REQUEST" }, { status: 400 });
    }
    const init = { method: req.method, headers: req.headers, signal: req.signal, body: payload };
    // Next's route body stream is consumed during inspection. Use fresh streams
    // for the lock check and the Better Auth handler.
    authRequest = new Request(req.url, init);
    try {
      const inspection = new Request(req.url, init);
      const type = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
      const address =
        type === "application/x-www-form-urlencoded" || type === "multipart/form-data"
          ? (await inspection.formData()).get("email")
          : (await inspection.json())?.email;
      if (typeof address === "string") email = address.trim().toLowerCase();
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
  const res = await base.POST(authRequest);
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
