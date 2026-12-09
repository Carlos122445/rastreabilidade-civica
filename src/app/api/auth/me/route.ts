import { NextResponse } from 'next/server';
import { currentUser, isAuthConfigured } from '@/lib/auth';
export const runtime = 'nodejs';
export async function GET() {
  if (!isAuthConfigured()) return NextResponse.json({ configured: false });
  const user = await currentUser();
  return NextResponse.json({ configured: true, user });
}
