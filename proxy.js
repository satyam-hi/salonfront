import { NextResponse } from "next/server";

export async function proxy(request) {
  const token = request.cookies.get("token")?.value;
  const id = request.cookies.get("id")?.value;
  const role = request.cookies.get("role")?.value;
  const path = request.nextUrl.pathname;

  const isPartnerPath = path.startsWith("/partner") || path.startsWith("/provider");
  const loginUrl = isPartnerPath ? "/login-provider" : "/login";

  if (!token || !role || !id) {
    return NextResponse.redirect(new URL(loginUrl, request.url));
  }

  let result = { valid: false };
  try {
    const endpoint =
      role === "2"
        ? "/api/providers/verify-token"
        : "/api/user/verify-token";

    const rawBase = (process.env.NEXT_PUBLIC_BACKEN_BASE_URL || "http://localhost:8000").trim().replace(/\/+$/, "");
    const baseUrl = /^https?:\/\//i.test(rawBase) ? rawBase : `http://${rawBase}`;

    const verifyReq = await fetch(
      `${baseUrl}${endpoint}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, token, role }),
      }
    );
    result = await verifyReq.json();
  } catch (error) {
    console.error("Token verify failed:", error);
    return NextResponse.redirect(new URL(loginUrl, request.url));
  }

  if (!result.valid) {
    const response = NextResponse.redirect(new URL(loginUrl, request.url));
    response.cookies.delete("token");
    response.cookies.delete("id");
    response.cookies.delete("role");
    return response;
  }

  // Strict role-based route protection
  if (path.startsWith("/customer") && role !== "1") {
    return NextResponse.redirect(new URL("/partner", request.url));
  }
  if (path.startsWith("/partner") && role !== "2") {
    return NextResponse.redirect(new URL("/customer", request.url));
  }
  if (path.startsWith("/admin") && !["1", "2"].includes(role)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/customer/:path*",
    "/partner/:path*",
    "/admin/:path*",
    "/user/:path*",
    "/provider/:path*",
  ],
};
