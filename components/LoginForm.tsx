"use client";

import { LEGAL_VERSION, MIN_AGE } from "@legymdary/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, useTransition } from "react";
import { signUp } from "@/app/login/actions";
import { GoogleIcon } from "@/components/icons";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { TermsTick } from "@/components/legal/Consent";
import { Logo } from "@/components/brand/Logo";
import { afterSignIn } from "@/lib/invite";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      if (mode === "signup") {
        const res = await signUp({ email, password, terms: agreed ? LEGAL_VERSION : "" });
        if (res.error) {
          setError(res.error);
          return;
        }
      }
      const res = await signIn("password", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError(
          res.code === "rate_limited"
            ? "Too many sign-in attempts. Please wait 15 minutes and try again."
            : mode === "signup"
              ? "Account created. Please sign in."
              : "Invalid email or password.",
        );
        if (mode === "signup") setMode("signin");
        return;
      }
      router.push(afterSignIn());
      router.refresh();
    });
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 text-center">
        <Logo className="text-4xl" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {mode === "signin"
            ? "Sign in to your gym diary."
            : "Start tracking your workouts."}
        </p>
      </div>

      <Card className="space-y-4">
        {googleEnabled && (
          <>
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => signIn("google", { callbackUrl: afterSignIn() })}
            >
              <GoogleIcon className="h-5 w-5" />
              Continue with Google
            </Button>
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wide text-zinc-600">
              <span className="h-px flex-1 bg-zinc-800" />
              or
              <span className="h-px flex-1 bg-zinc-800" />
            </div>
          </>
        )}

        <form onSubmit={submit} className="space-y-3">
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputClass}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              className={inputClass}
            />
          </Field>
          {mode === "signup" && <TermsTick on={agreed} onChange={setAgreed} minAge={MIN_AGE} />}
          {error && <p className="text-sm text-zinc-300">{error}</p>}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={pending || !email || !password || (mode === "signup" && !agreed)}
          >
            {pending
              ? "Please wait…"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>

        <p className="text-center text-sm text-zinc-500">
          {mode === "signin"
            ? "Don't have an account? "
            : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signin" ? "signup" : "signin"));
              setError(null);
            }}
            className="font-medium text-zinc-200 underline-offset-2 hover:underline"
          >
            {mode === "signin" ? "Create one" : "Sign in"}
          </button>
        </p>
      </Card>
      <p className="mt-5 text-center text-xs text-zinc-500">
        <Link href="/terms" className="underline-offset-2 hover:underline">
          Terms
        </Link>
        {" · "}
        <Link href="/privacy" className="underline-offset-2 hover:underline">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}
