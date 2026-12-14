import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const ADMIN_COOKIE = 'zurka_admin';
export const ACCESS_COOKIE = 'zurka_vstop';

const adminSecret = () => process.env.ADMIN_PASSWORD || '';

export function sign(value) {
  return crypto.createHmac('sha256', `zurka2027:${adminSecret()}`).update(value).digest('hex');
}

export function safeEqual(a, b) {
  const A = Buffer.from(String(a ?? ''));
  const B = Buffer.from(String(b ?? ''));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

export function normCode(code) {
  return String(code || '').trim().toLowerCase();
}

export function accessToken(code) {
  return sign(`access:${normCode(code)}`);
}

export async function isAdmin() {
  if (!adminSecret()) return false;
  const c = (await cookies()).get(ADMIN_COOKIE)?.value;
  return !!c && safeEqual(c, sign('admin'));
}

export async function hasAccess(accessCode) {
  if (await isAdmin()) return true;
  if (!accessCode) return false;
  const c = (await cookies()).get(ACCESS_COOKIE)?.value;
  return !!c && safeEqual(c, accessToken(accessCode));
}

export function hashPin(guestId, pin) {
  return crypto.createHash('sha256').update(`pin:${guestId}:${String(pin).trim()}`).digest('hex');
}

export const cookieOpts = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 60,
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function fail(message, status = 400) {
  return json({ error: message }, status);
}
