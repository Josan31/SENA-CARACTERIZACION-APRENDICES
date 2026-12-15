import Sidebar from "@/components/admin/Sidebar";
import AuthGuard from "@/components/auth/AuthGuard";
import { Footer } from "@/components/Footer";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredRole="admin">
      <div className="flex h-screen w-full flex-col lg:flex-row overflow-hidden bg-[#edf4f7] font-primary text-slate-800 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {/* Barra lateral institucional del administrador */}
        <Sidebar />

        {/* Área principal desplazable de contenido */}
        <main className="flex flex-1 flex-col overflow-y-auto min-w-0">
          <div className="flex min-h-full flex-1 flex-col">
            <div className="min-w-0 flex-1">{children}</div>
            <Footer />
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}
