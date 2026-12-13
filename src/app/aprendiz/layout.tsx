import SidebarAprendiz from "@/components/aprendiz/SidebarAprendiz";
import AuthGuard from "@/components/auth/AuthGuard";
import { Footer } from "@/components/Footer";

export default function AprendizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredRole="aprendiz">
      <div className="flex h-screen w-full flex-col lg:flex-row overflow-hidden bg-[#f0fafc] font-primary text-slate-800 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {/* Barra lateral institucional del aprendiz */}
        <SidebarAprendiz />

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
