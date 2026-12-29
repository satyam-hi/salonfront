import Header from "@/app/component/web/header";
import Footer from "@/app/component/web/footer";

export default function WebLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
