import { NextResponse } from "next/server";

export function GET() {
  const res = NextResponse.json({ success: true });
  res.cookies.set("admincode", "", { path: "/", expires: new Date(0) });
  return res;
}
