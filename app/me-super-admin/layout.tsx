import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import SuperAdminHeader from "@/app/component/admin/superadminheader";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const adminCode = cookieStore.get("admincode")?.value;

  if (!adminCode) {
    redirect("/super-admin-login");
  }

  let verified = false;
  try {
    const rawBase = (process.env.NEXT_PUBLIC_BACKEN_BASE_URL || "http://localhost:8000").trim().replace(/\/+$/, "");
    const baseUrl = /^https?:\/\//i.test(rawBase) ? rawBase : `http://${rawBase}`;
    const res = await fetch(
      `${baseUrl}/api/super-admin/verify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminCode }),
        cache: "no-store",
      }
    );
    const data = await res.json();
    verified = res.ok && data.success === true;
  } catch {
    verified = false;
  }

  if (!verified) {
    redirect("/super-admin-login");
  }

  return (
    <div className="min-h-screen bg-[#FAF7F5] flex flex-col">
      <SuperAdminHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
