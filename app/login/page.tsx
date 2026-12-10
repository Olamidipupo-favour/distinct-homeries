"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button, Card, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(false);
  const [lastUsed, setLastUsed] = useState<string | null>(null);

  useEffect(() => {
    try { setLastUsed(localStorage.getItem("dh_last_login")); } catch {}
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    try { localStorage.setItem("dh_last_login", "email"); } catch {}
    router.push(next);
    router.refresh();
  }

  async function signInWithGoogle() {
    setSsoLoading(true);
    setError(null);
    try { localStorage.setItem("dh_last_login", "google"); } catch {}
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(error.message);
      setSsoLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link href="/" className="inline-flex items-center gap-3">
          <img src="/dh.jpg" alt="Distinct Homeries logo" width={40} height={40} className="h-10 w-10 rounded-full object-cover" />
          <span className="font-heading text-lg text-foreground">Distinct Homeries</span>
        </Link>
        <h1 className="mt-6 text-[28px] font-normal text-foreground">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">Continue with Google, or use your email.</p>

        <div className="mt-8 space-y-3">
          <div className="relative">
            {lastUsed === "google" ? (
              <span className="absolute -top-2 right-3 z-10 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white shadow">Last used</span>
            ) : null}
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={ssoLoading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted disabled:opacity-60"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC5E" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {ssoLoading ? "Connecting..." : "Continue with Google"}
            </button>
          </div>
        </div>

        <div className="my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {lastUsed === "email" ? (
            <div className="flex justify-end">
              <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white shadow">Last used</span>
            </div>
          ) : null}
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="rounded-xl" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="rounded-xl" />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" className="w-full rounded-full" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</Button>
        </form>
        <p className="mt-6 text-sm text-muted-foreground">
          No account? <Link href="/signup" className="text-foreground underline underline-offset-4">Sign up</Link>
        </p>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
