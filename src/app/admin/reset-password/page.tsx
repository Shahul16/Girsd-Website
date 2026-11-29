"use client";

import { useState, type FormEvent, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

function ResetPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [tokenValid, setTokenValid] = useState(true);
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    async function checkSession() {
      try {
        const supabase = getSupabase(); if (!supabase) {
          setTokenValid(false);
          setError("Supabase is not configured. Please contact support.");
          setSessionChecked(true);
          return;
        }
        
        // Check if we have a valid recovery session
        const { data: { session } } = await supabase.auth.getSession();
        
        // For password reset, we expect either:
        // 1. A valid session from the recovery link, or
        // 2. No session yet if user just clicked the link
        
        const accessToken = searchParams.get("access_token");
        const refreshToken = searchParams.get("refresh_token");
        const type = searchParams.get("type");
        
        // If we have recovery tokens, validate the session
        if (accessToken && refreshToken && type === "recovery") {
          // Session looks valid, check if user is in admin allowlist
          const { data: { user } } = await supabase.auth.getUser();
          
          if (!user) {
            // User not in allowlist or session invalid
            setTokenValid(false);
            setError("Your recovery session is not valid for admin access.");
          }
        } else if (!accessToken && !refreshToken) {
          // User didn't come from email link, redirect to forgot password
          console.warn("No recovery tokens found, redirecting to forgot password");
          setTimeout(() => {
            router.push("/admin/forgot-password");
          }, 2000);
          setTokenValid(false);
          setError("Invalid reset link. Please request a new one.");
        } else {
          // Missing required tokens
          setTokenValid(false);
          setError("Invalid or expired reset link. Please request a new one.");
        }
        
        setSessionChecked(true);
      } catch (err) {
        console.error("Session check error:", err);
        setTokenValid(false);
        setError("Invalid or expired reset link. Please request a new one.");
        setSessionChecked(true);
      }
    }
    
    checkSession();
  }, [searchParams, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    
    if (!tokenValid) return;
    
    if (!password) {
      setError("Please enter a new password.");
      return;
    }
    
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setBusy(true);

    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 400) {
          setError(data.error || "Invalid or expired reset session. Please request a new reset link.");
        } else {
          setError(data.error || "Failed to reset password. Please try again.");
        }
        return;
      }

      setSuccess(true);
      
      // Optional: sign out the user after password change for security
      // or redirect to login page
    } catch (err) {
      console.error("Reset password network error:", err);
      setError("Failed to connect to server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!tokenValid && !success && sessionChecked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-4 py-12">
        <div className="w-full max-w-md text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Invalid Reset Link</h1>
          <p className="mt-2 text-slate-400">{error}</p>
          <Link href="/admin/forgot-password" className="mt-6 inline-block btn-gold text-sm py-2 px-6">
            Request New Link
          </Link>
        </div>
      </div>
    );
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
          <p className="mt-2 text-sm text-slate-400">Set New Password</p>
        </div>

        {/* Form Card */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md">
          {!success ? (
            <form onSubmit={onSubmit} className="space-y-6" aria-label="Reset password form">
              {error && (
                <div role="alert" className="rounded-lg bg-red-500/20 px-4 py-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-white">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    minLength={8}
                    className="w-full rounded-lg border border-white/10 bg-black/20 py-3 px-4 text-white placeholder-slate-500 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold transition pr-12"
                    placeholder="Enter new password (min 8 characters)"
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
                <p className="mt-1 text-xs text-slate-500">Must be at least 8 characters</p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-white">
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-white/10 bg-black/20 py-3 px-4 text-white placeholder-slate-500 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold transition"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={busy}
                />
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
                    Resetting...
                  </span>
                ) : (
                  "Reset Password"
                )}
              </button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 mx-auto">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-400">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Password Reset Successful</h2>
              <p className="text-slate-300">
                Your password has been updated. You can now sign in with your new password.
              </p>
              <Link href="/admin/login" className="mt-4 inline-block btn-gold text-sm py-2 px-6">
                Sign In
              </Link>
            </div>
          )}

          {/* Back Link */}
          <div className="mt-6 text-center">
            <Link href="/admin/login" className="text-sm text-slate-400 hover:text-white transition">
              ← Back to Sign In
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-navy">
        <div className="flex flex-col items-center gap-4 text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gold border-t-transparent" />
          <p className="text-slate-300">Loading...</p>
        </div>
      </div>
    }>
      <ResetPasswordPageContent />
    </Suspense>
  );
}