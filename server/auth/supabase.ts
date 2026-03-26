import type { Express, RequestHandler } from "express";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import jwt from "jsonwebtoken";
import { authStorage } from "./storage";
import { verifyPassword } from "./crypto";

const JWT_COOKIE = "cultfam_token";
const JWT_EXPIRY_SECONDS = 7 * 24 * 60 * 60;

function jwtSecret(): string {
  return process.env.SESSION_SECRET!;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);

  passport.use(
    new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
      try {
        const user = await authStorage.getUserByEmail(email.toLowerCase().trim());
        if (!user || !user.passwordHash) {
          return done(null, false, { message: "Invalid email or password" });
        }
        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) {
          return done(null, false, { message: "Invalid email or password" });
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  app.use(passport.initialize());
}

export function issueToken(res: any, user: any): void {
  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    jwtSecret(),
    { expiresIn: JWT_EXPIRY_SECONDS }
  );

  res.cookie(JWT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: JWT_EXPIRY_SECONDS * 1000,
    path: "/",
  });
}

export function clearToken(res: any): void {
  res.clearCookie(JWT_COOKIE, { path: "/" });
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  const token = (req as any).cookies?.[JWT_COOKIE];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const payload = jwt.verify(token, jwtSecret()) as any;
    (req as any).user = {
      id: payload.sub,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: payload.role,
      claims: {
        sub: payload.sub,
        email: payload.email,
        first_name: payload.firstName,
        last_name: payload.lastName,
      },
    };
    return next();
  } catch {
    clearToken(res);
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export const supabase = null as any;
