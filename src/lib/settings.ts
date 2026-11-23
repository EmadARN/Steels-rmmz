import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";

export const getSettings = unstable_cache(
  async () => {
    const rows = await db.select().from(settings);
    return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, string>;
  },
  ["app-settings"],
  { revalidate: 300, tags: ["settings"] },
);
