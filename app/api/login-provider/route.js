import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();
    const rawBase = (process.env.NEXT_PUBLIC_BACKEN_BASE_URL || "http://localhost:8000").trim().replace(/\/+$/, "");
    const baseUrl = /^https?:\/\//i.test(rawBase) ? rawBase : `http://${rawBase}`;
    const response = await fetch(
      `${baseUrl}/api/providers/login`,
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
      provider: {
        sprovid: data.provider.sprovid,
        name: data.provider.name,
        salonName: data.provider.salonName,
        email: data.provider.email,
        role: data.provider.roll || "2",
      },
    });

    const opts = {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    };

    res.cookies.set("token", data.token || data.provider.accesstoken, opts);
    res.cookies.set("role", String(data.provider.roll || "2"), opts);
    res.cookies.set("id", data.provider.sprovid, opts);

    return res;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Server unreachable. Please try again." },
      { status: 500 }
    );
  }
}
