import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();
    const rawBase = (process.env.NEXT_PUBLIC_BACKEN_BASE_URL || "http://localhost:8000").trim().replace(/\/+$/, "");
    const baseUrl = /^https?:\/\//i.test(rawBase) ? rawBase : `http://${rawBase}`;
    const response = await fetch(
      `${baseUrl}/api/user/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      return NextResponse.json(
        { success: false, message: data.message || "Login failed" },
        { status: response.status || 401 }
      );
    }

    const res = NextResponse.json({
      success: true,
      user: {
        suid: data.user.suid,
        name: data.user.name,
        email: data.user.email,
        role: data.user.roll || "1",
      },
    });

    const opts = {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    };

    res.cookies.set("token", data.token || data.user.accesstoken, opts);
    res.cookies.set("role", String(data.user.roll || "1"), opts);
    res.cookies.set("id", data.user.suid, opts);

    return res;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Server unreachable. Please try again." },
      { status: 500 }
    );
  }
}
