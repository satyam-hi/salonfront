import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();

    const configuredUrl =
      process.env.BACKEND_BASE_URL ||
      process.env.NEXT_PUBLIC_BACKEN_BASE_URL ||
      "http://localhost:8000";
    const backendUrl = /^https?:\/\//i.test(configuredUrl)
      ? configuredUrl
      : `http://${configuredUrl}`;
    const loginUrl = `${backendUrl.replace(/\/$/, "")}/api/super-admin/login`;

    const response = await fetch(
      loginUrl,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    let data;
    try {
      data = await response.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Backend returned an invalid response" },
        { status: 502 }
      );
    }

    if (!response.ok || !data.success) {
      return NextResponse.json(
        { success: false, message: data.message || "Invalid credentials" },
        { status: response.ok ? 401 : response.status }
      );
    }

    if (!data.adminCode) {
      return NextResponse.json(
        { success: false, message: "Backend login response is missing adminCode" },
        { status: 502 }
      );
    }

    const res = NextResponse.json({
      success: true,
      name: data.name || "Super Admin",
    });

    res.cookies.set("admincode", data.adminCode, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request" },
        { status: 400 }
      );
    }

    console.error("Admin login proxy error:", error);
    return NextResponse.json(
      { success: false, message: "Backend server unreachable" },
      { status: 502 }
    );
  }
}
