import type { Express } from "express";
import passport from "passport";
import rateLimit from "express-rate-limit";
import { authStorage } from "./storage";
import { isAuthenticated, issueToken, clearToken } from "./supabase";
import { hashPassword, generateToken } from "./crypto";
import { sendPasswordResetEmail } from "../email";
import { supabaseAdmin } from "../supabase";

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
  keyGenerator: (req: any) => req.ip ?? "unknown",
  handler: (_req, res) => {
    res.status(429).json({ message: "Too many login attempts. Please try again in 15 minutes." });
  },
});

export function registerAuthRoutes(app: Express): void {
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;
      if (!email || !password || !firstName) {
        return res.status(400).json({ message: "Email, password and first name are required" });
      }
      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      const existing = await authStorage.getUserByEmail(email.toLowerCase().trim());
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }
      const user = await authStorage.createUser({ email, password, firstName, lastName });
      issueToken(res, user);
      const { passwordHash, passwordResetToken, passwordResetExpiry, ...safeUser } = user;
      return res.status(201).json(safeUser);
    } catch (err: any) {
      console.error("Register error:", err);
      return res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", loginRateLimiter, (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid email or password" });
      }
      issueToken(res, user);
      const { passwordHash, passwordResetToken, passwordResetExpiry, ...safeUser } = user;
      return res.json(safeUser);
    })(req, res, next);
  });

  app.post("/api/auth/supabase-login", async (req, res) => {
    try {
      const { access_token } = req.body;
      if (!access_token) return res.status(400).json({ message: "access_token is required" });

      if (!supabaseAdmin) {
        return res.status(503).json({ message: "Supabase integration not configured" });
      }

      const { data: { user }, error } = await supabaseAdmin.auth.getUser(access_token);
      if (error || !user || !user.email) {
        return res.status(401).json({ message: "Invalid Supabase token" });
      }

      let dbUser = await authStorage.getUserBySupabaseId(user.id);
      if (!dbUser) {
        dbUser = await authStorage.getUserByEmail(user.email.toLowerCase());
        if (dbUser) {
          await authStorage.linkSupabaseId(dbUser.id, user.id);
        } else {
          const firstName = (user.user_metadata?.first_name as string) || user.email.split("@")[0];
          const lastName = (user.user_metadata?.last_name as string) || null;
          dbUser = await authStorage.createUserFromSupabase({ supabaseAuthId: user.id, email: user.email, firstName, lastName });
        }
      }

      issueToken(res, dbUser);
      const { passwordHash, passwordResetToken, passwordResetExpiry, ...safeUser } = dbUser;
      return res.json(safeUser);
    } catch (err: any) {
      console.error("Supabase login error:", err);
      return res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    clearToken(res);
    res.json({ ok: true });
  });

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { passwordHash, passwordResetToken, passwordResetExpiry, ...safeUser } = user;
      return res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      return res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });

      const user = await authStorage.getUserByEmail(email.toLowerCase().trim());
      if (!user) return res.json({ ok: true });

      const domain = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS?.split(",")[0];
      const baseUrl = domain ? `https://${domain}` : `${req.protocol}://${req.get("host")}`;

      if (user.supabaseAuthId && supabaseAdmin) {
        await supabaseAdmin.auth.resetPasswordForEmail(email.toLowerCase().trim(), {
          redirectTo: `${baseUrl}/reset-password`,
        });
        return res.json({ ok: true });
      }

      const token = generateToken();
      const expiry = new Date(Date.now() + 60 * 60 * 1000);
      await authStorage.setPasswordResetToken(user.id, token, expiry);
      await sendPasswordResetEmail(email, `${baseUrl}/reset-password?token=${token}`);
      return res.json({ ok: true });
    } catch (err: any) {
      console.error("Forgot password error:", err);
      return res.status(500).json({ message: "Failed to process request" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) {
        return res.status(400).json({ message: "Token and password are required" });
      }
      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }

      const user = await authStorage.getUserByResetToken(token);
      if (!user) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }
      if (user.passwordResetExpiry && user.passwordResetExpiry < new Date()) {
        return res.status(400).json({ message: "Reset token has expired" });
      }

      const hash = await hashPassword(password);
      await authStorage.updatePasswordHash(user.id, hash);
      await authStorage.clearPasswordResetToken(user.id);

      return res.json({ ok: true });
    } catch (err: any) {
      console.error("Reset password error:", err);
      return res.status(500).json({ message: "Failed to reset password" });
    }
  });
}

export function registerAuthRoutesOld(_app: Express): void {}
