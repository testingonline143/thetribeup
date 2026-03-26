import { db } from "../db";
import { users } from "../../shared/models/auth";
import { isNull, eq, sql } from "drizzle-orm";
import { supabaseAdmin } from "../supabase";

export async function migrateUsersToSupabase(): Promise<{ migrated: number; failed: number; skipped: number }> {
  const unmigrated = await db.select().from(users).where(isNull(users.supabaseAuthId));
  console.log(`[migrate] ${unmigrated.length} users without Supabase Auth ID`);

  let migrated = 0;
  let failed = 0;
  let skipped = 0;

  for (const user of unmigrated) {
    if (!user.email) {
      skipped++;
      continue;
    }

    try {
      let supabaseId: string | null = null;

      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        email_confirm: true,
        user_metadata: { first_name: user.firstName ?? "", last_name: user.lastName ?? "" },
      });

      if (error) {
        if (error.message?.includes("already been registered") || error.message?.includes("already exists")) {
          const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
          const found = list?.users?.find((u) => u.email === user.email);
          if (found) supabaseId = found.id;
          else { failed++; continue; }
        } else {
          console.error(`[migrate] ${user.email}: ${error.message}`);
          failed++;
          continue;
        }
      } else {
        supabaseId = data?.user?.id ?? null;
      }

      if (supabaseId) {
        await db.update(users).set({ supabaseAuthId: supabaseId }).where(eq(users.id, user.id));
        console.log(`[migrate] ✅ ${user.email}`);
        migrated++;
      } else {
        failed++;
      }
    } catch (err: any) {
      console.error(`[migrate] Error: ${user.email} — ${err.message}`);
      failed++;
    }
  }

  console.log(`[migrate] Done: migrated=${migrated} failed=${failed} skipped=${skipped}`);
  return { migrated, failed, skipped };
}
