"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    setError("");
    setSuccess(false);
    setBusy(true);

    try {
      const res = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 503) {
          setError("Password reset is temporarily unavailable. Please try again later.");
        } else if (res.status === 429) {
          setError(data.error || "Too many attempts. Please try again later.");
        } else {
          setError(data.error || "We couldn't process the request. Please try again.");
        }
        return;
      }

      setSuccess(true);
    } catch (err) {
      console.error("Password reset network error:", err);
      setError("Failed to connect to server. Please try again.");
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
          <p className="mt-2 text-sm text-slate-400">Password Reset Request</p>
        </div>

        {/* Form Card */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md">
          {!success ? (
            <form onSubmit={onSubmit} className="space-y-6" aria-label="Forgot password form">
              {error && (
                <div role="alert" className="rounded-lg bg-red-500/20 px-4 py-3 text-sm text-red-300">
                  {error}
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
                  placeholder="Enter your admin email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                    Sending...
                  </span>
                ) : (
                  "Send Reset Link"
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
              <h2 className="text-xl font-bold text-white">Check Your Email</h2>
              <p className="text-slate-300">
                If {email} is an authorized admin account, you will receive a password reset link shortly.
              </p>
              <p className="text-sm text-slate-500">
                The link will expire in 1 hour. Please check your spam folder if you do not see it.
              </p>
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