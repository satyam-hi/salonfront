import { NextResponse } from "next/server";

export function GET() {
  const res = NextResponse.json({ success: true });
  const opts = { path: "/", expires: new Date(0) };
  res.cookies.set("token", "", opts);
  res.cookies.set("role", "", opts);
  res.cookies.set("id", "", opts);
  return res;
}
