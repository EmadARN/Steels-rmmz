import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, roles, userRoles, auditEvents } from "../src/db/schema";
import { auth } from "../src/lib/auth";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Administrator";
  if (!email || !password) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment. Never commit them.");
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("ADMIN_PASSWORD must be at least 10 characters.");
    process.exit(1);
  }
  const [existing] = await db.select().from(user).where(eq(user.email, email)).limit(1);
  let userId = existing?.id;
  if (!userId) {
    const res = await auth.api.signUpEmail({ body: { email, password, name } });
    if (!res?.user) throw new Error("signUpEmail failed");
    userId = res.user.id;
    console.log("Created user", email);
  } else {
    console.log("User exists, ensuring role only:", email);
  }
  const [superRole] = await db.select().from(roles).where(eq(roles.key, "super_admin")).limit(1);
  if (!superRole) throw new Error("super_admin role missing — run npm run db:seed first");
  await db.insert(userRoles).values({ userId, roleId: superRole.id }).onConflictDoNothing();
  await db
    .insert(auditEvents)
    .values({ actorId: userId, action: "admin.bootstrap", entity: "user", entityId: userId });
  console.log("super_admin role ensured for", email);
  process.exit(0);
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
