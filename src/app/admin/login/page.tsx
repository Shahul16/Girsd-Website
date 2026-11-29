"use client";

import { useState, type FormEvent, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function AdminLoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Check for error from middleware redirect
  const middlewareError = searchParams.get("error");
  const [initialError, setInitialError] = useState<string | null>(null);

  useEffect(() => {
    if (middlewareError === "unauthorized") {
      setInitialError("This account is not authorized for admin access.");
    } else if (middlewareError === "expired") {
      setInitialError("Your session has expired. Please sign in again.");
    }
  }, [middlewareError]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setError("");
    setInitialError(null);
    setBusy(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setError(data.error || "This email is not authorized for admin access.");
        } else if (res.status === 401) {
          setError(data.error || "Invalid email or password. Please try again.");
        } else if (res.status === 429) {
          setError(data.error || "Too many attempts. Please try again later.");
        } else if (res.status === 503) {
          setError(data.error || "Admin access is not configured. Please contact support.");
        } else if (res.status === 500) {
          setError(data.error || "Authentication failed. Please try again.");
        } else {
          setError(data.error || "Authentication failed. Please try again.");
        }
        return;
      }

      // Success - user is now authenticated via Supabase session cookies
      // Force refresh to pick up the new session
      console.log("Admin login successful, refreshing...");
      
      // Clear any stored credentials (security best practice)
      setPassword("");
      
      // Redirect to admin dashboard
      router.push("/admin");
      router.refresh();
    } catch (err) {
      console.error("Login network error:", err);
      setError("Failed to connect to server. Please check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo / Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
            </div>
          </div>
          <h1 className="font-display text-3xl font-bold text-white">GIRSD CMS Console</h1>
          <p className="mt-2 text-sm text-slate-400">Staff & Management Sign In</p>
        </div>

        {/* Login Card */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md">
          <form onSubmit={onSubmit} className="space-y-6" aria-label="Admin login form">
            {(error || initialError) && (
              <div role="alert" className="rounded-lg bg-red-500/20 px-4 py-3 text-sm text-red-300">
                {error || initialError}
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-white">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="w-full rounded-lg border border-white/10 bg-black/20 py-3 px-4 text-white placeholder-slate-500 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold transition"
                placeholder="Enter your admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-white">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-white/10 bg-black/20 py-3 px-4 text-white placeholder-slate-500 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold transition pr-12"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="absolute right-3 top-3 text-slate-400 hover:text-white"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-gold w-full disabled:opacity-60 py-3 text-lg transition-all duration-200 hover:shadow-lg hover:shadow-gold/20"
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Authenticating...
                </span>
              ) : (
                "Sign In to Console"
              )}
            </button>
          </form>

          {/* Forgot Password Link */}
          <div className="mt-4 text-center">
            <Link
              href="/admin/forgot-password"
              className="text-sm text-gold hover:text-gold-light transition"
            >
              Forgot your password?
            </Link>
          </div>

          {/* Info Box */}
          <div className="mt-6 rounded-lg bg-blue-500/10 p-4">
            <p className="text-xs text-slate-300">
              <strong className="text-blue-300">Important:</strong> This area is restricted to authorized staff only. All access is logged and monitored.
            </p>
          </div>

          {/* Back Link */}
          <div className="mt-6 text-center">
            <Link href="/" className="text-sm text-slate-400 hover:text-white transition">
              ← Back to Main Website
            </Link>
          </div>
        </div>

        {/* Security Disclaimer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500">
            Protected by advanced authentication system. Unauthorized access is prohibited.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-navy"><div className="flex flex-col items-center gap-4 text-white"><div className="h-8 w-8 animate-spin rounded-full border-4 border-gold border-t-transparent" /><p className="text-slate-300">Loading...</p></div></div>}><AdminLoginPageContent /></Suspense>;
}