"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

/**
 * ProtectedRoute wrapper component
 * Redirects unauthenticated users to login or admin login based on requirements
 */
export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthenticatedAdmin, setIsAuthenticatedAdmin] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      try {
        // Check member authentication
        if (user) {
          setIsAuthenticated(true);
        }

        // Check admin authentication
        if (requireAdmin) {
          const res = await fetch("/api/admin/session", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            setIsAuthenticatedAdmin(data.authenticated);
          }
        } else {
          setIsAuthenticatedAdmin(true); // No admin auth required
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
      } finally {
        setLoading(false);
      }
    }

    if (ready) {
      checkAuth();
    }
  }, [user, ready, requireAdmin]);

  useEffect(() => {
    if (!loading && ready) {
      if (requireAdmin) {
        if (!isAuthenticatedAdmin) {
          // Redirect to admin login
          router.push("/admin/login");
        }
      } else if (!isAuthenticated) {
        // Redirect to member login
        router.push("/login");
      }
    }
  }, [loading, isAuthenticated, isAuthenticatedAdmin, requireAdmin, router, ready]);

  if (loading || !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-gold"></div>
          <p className="mt-4 text-white">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAuthenticatedAdmin) {
    return null;
  }

  if (!requireAdmin && !isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

export default ProtectedRoute;
