"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getUser,
  getToken,
  canAccessAdmin,
  canAccessAprendiz,
  getDefaultRouteForUser,
} from "@/lib/auth";

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "aprendiz" | string;
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    function checkAuth() {
      setIsAuthorized(false);

      const token = getToken();
      const user = getUser();

      if (!token || !user) {
        router.replace("/login");
        return;
      }

      if (
        user.debeRestablecerPassword &&
        window.location.pathname !== "/cambiar-password"
      ) {
        router.replace("/cambiar-password");
        return;
      }

      if (requiredRole === "admin") {
        if (!canAccessAdmin(user)) {
          if (canAccessAprendiz(user)) {
            router.replace("/aprendiz");
          } else {
            router.replace("/login");
          }
          return;
        }
      } else if (requiredRole === "aprendiz") {
        if (!canAccessAprendiz(user)) {
          if (canAccessAdmin(user)) {
            router.replace("/admin");
          } else {
            router.replace("/login");
          }
          return;
        }
      } else if (requiredRole && user.rol !== requiredRole) {
        const target = getDefaultRouteForUser(user);
        if (window.location.pathname.startsWith(target)) {
          setIsAuthorized(true);
          return;
        }
        router.replace(target);
        return;
      }

      setIsAuthorized(true);
    }

    checkAuth();

    function onPageShow() {
      checkAuth();
    }

    function onStorage() {
      checkAuth();
    }

    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", onPageShow);
    window.addEventListener("storage", onStorage);
    window.addEventListener("sena-session-changed", onStorage);

    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", onPageShow);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("sena-session-changed", onStorage);
    };
  }, [requiredRole, router]);

  if (!isAuthorized) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#f8fafc] font-primary select-none">
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <div className="absolute h-full w-full animate-ping rounded-full bg-sena-green/20" />
            <div className="h-10 w-10 animate-spin rounded-full border-3 border-sena-green border-t-transparent" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-sena-navy tracking-wide">
              CARACTERIZA SENA
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Validando credenciales institucionales...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
