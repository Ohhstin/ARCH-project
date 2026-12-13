"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2Icon } from "lucide-react";
import { LogoIcon } from "@/components/admin/shell/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { studioNames, type Studio } from "@/lib/studio";

function LoginForm() {
  const [password, setPassword] = useState("");
  const [studio, setStudio] = useState<Studio>("end");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const next = useSearchParams().get("next");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, studio }),
    });
    if (res.ok) {
      // Only follow same-site admin paths.
      router.replace(next?.startsWith("/admin/") ? next : "/admin/dashboard");
      router.refresh();
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError(body.error ?? "Sign in failed. Please try again.");
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label>Choose a studio</Label>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Studio">
          {(["end", "muttom"] as const).map(option => (
            <button key={option} type="button" onClick={() => setStudio(option)}
              aria-pressed={studio === option}
              className="rounded-lg border px-3 py-3 text-left text-sm font-medium transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-muted">
              {studioNames[option]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="cms-password">Password</Label>
        <Input
          id="cms-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoFocus
          autoComplete="current-password"
          aria-invalid={!!error}
          aria-describedby={error ? "cms-login-error" : undefined}
          className="h-10"
        />
        {error && (
          <p id="cms-login-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" className="h-10" disabled={loading || !password}>
        {loading && <Loader2Icon className="animate-spin" />}
        {loading ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoIcon className="size-10" />
          <h1 className="mt-4 text-xl font-semibold tracking-tight">Content studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to edit the website.</p>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {/* Full page load so admin-only styles don't carry over to the site. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="hover:text-foreground">← Back to website</a>
        </p>
      </div>
    </div>
  );
}
