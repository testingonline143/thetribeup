import { users, type User } from "@shared/models/auth";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./crypto";

export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserBySupabaseId(supabaseId: string): Promise<User | undefined>;
  linkSupabaseId(userId: string, supabaseId: string): Promise<void>;
  createUserFromSupabase(data: { supabaseAuthId: string; email: string; firstName: string; lastName?: string | null }): Promise<User>;
  createUser(data: { email: string; password: string; firstName: string; lastName?: string | null }): Promise<User>;
  getOrCreateUser(data: { id: string; email: string; name: string }): Promise<User>;
  upsertUser(user: {
    id: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    profileImageUrl: string | null;
  }): Promise<User>;
  setPasswordResetToken(userId: string, token: string, expiry: Date): Promise<void>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  updatePasswordHash(userId: string, hash: string): Promise<void>;
  clearPasswordResetToken(userId: string): Promise<void>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserBySupabaseId(supabaseId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.supabaseAuthId, supabaseId));
    return user;
  }

  async linkSupabaseId(userId: string, supabaseId: string): Promise<void> {
    await db.update(users).set({ supabaseAuthId: supabaseId, updatedAt: new Date() }).where(eq(users.id, userId));
  }

  async createUserFromSupabase(data: { supabaseAuthId: string; email: string; firstName: string; lastName?: string | null }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        email: data.email.toLowerCase().trim(),
        firstName: data.firstName,
        lastName: data.lastName ?? null,
        supabaseAuthId: data.supabaseAuthId,
      })
      .returning();
    return user;
  }

  async createUser(data: { email: string; password: string; firstName: string; lastName?: string | null }): Promise<User> {
    const passwordHash = await hashPassword(data.password);
    const [user] = await db
      .insert(users)
      .values({
        email: data.email.toLowerCase().trim(),
        firstName: data.firstName,
        lastName: data.lastName ?? null,
        passwordHash,
      })
      .returning();
    return user;
  }

  async getOrCreateUser(data: { id: string; email: string; name: string }): Promise<User> {
    const existing = await this.getUser(data.id);
    if (existing) return existing;

    const nameParts = data.name.trim().split(" ");
    const firstName = nameParts[0] ?? "";
    const lastName = nameParts.slice(1).join(" ") || null;

    return this.upsertUser({
      id: data.id,
      email: data.email,
      firstName,
      lastName,
      profileImageUrl: null,
    });
  }

  async upsertUser(user: {
    id: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    profileImageUrl: string | null;
  }): Promise<User> {
    const [upserted] = await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          updatedAt: new Date(),
        },
      })
      .returning();
    return upserted;
  }

  async setPasswordResetToken(userId: string, token: string, expiry: Date): Promise<void> {
    await db
      .update(users)
      .set({ passwordResetToken: token, passwordResetExpiry: expiry })
      .where(eq(users.id, userId));
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.passwordResetToken, token));
    return user;
  }

  async updatePasswordHash(userId: string, hash: string): Promise<void> {
    await db
      .update(users)
      .set({ passwordHash: hash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async clearPasswordResetToken(userId: string): Promise<void> {
    await db
      .update(users)
      .set({ passwordResetToken: null, passwordResetExpiry: null })
      .where(eq(users.id, userId));
  }
}

export const authStorage = new AuthStorage();
