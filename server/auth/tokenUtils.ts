import crypto from "crypto";

function getCheckinSecret(): string {
  return process.env.CHECKIN_SECRET ?? "no-checkin-secret-configured";
}

export function hashCheckinToken(rawToken: string): string {
  return crypto.createHmac("sha256", getCheckinSecret()).update(rawToken).digest("hex");
}

export function isTokenHashed(token: string): boolean {
  return /^[0-9a-f]{64}$/.test(token);
}

export function validateCheckinSecret(): void {
  if (!process.env.CHECKIN_SECRET) {
    console.warn("[auth] CHECKIN_SECRET not set — checkin token validation disabled (non-Replit environment).");
  }
}
