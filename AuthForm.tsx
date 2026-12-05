"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { TopNavBar } from "@/components/TopNavBar";
import { useTheme } from "@/components/ThemeProvider";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { user, loading: authLoading, login, register } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  const isSignup = mode === "signup";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (isSignup && name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter a valid email address.");
      return;
    }
    if (isSignup && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!isSignup && password.length === 0) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await register(name.trim(), trimmedEmail, password);
      } else {
        await login(trimmedEmail, password);
      }
      router.replace("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(
          "Unable to connect to the ResearchDex API. Check that the backend server is running."
        );
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <TopNavBar />
      <main className="grid min-h-[calc(100vh-77px)] place-items-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className="rd-card w-full max-w-[440px] p-7 sm:p-9"
          noValidate
        >
          <div className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight">
            <span
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] font-serif text-[19px] font-bold"
              style={{
                backgroundColor: "var(--green)",
                color: theme === "dark" ? "#111b19" : "#ffffff",
              }}
            >
              R
            </span>
            <span>ResearchDex</span>
          </div>

          <div
            className="mt-7 text-[11px] font-bold tracking-[1.4px] uppercase"
            style={{ color: "var(--muted)" }}
          >
            {isSignup ? "YOUR RESEARCH WORKSPACE" : "WELCOME BACK"}
          </div>
          <h1 className="mt-2 mb-1.5 text-[25px] leading-tight font-semibold tracking-[-0.8px]">
            {isSignup ? "Create your account" : "Sign in to ResearchDex"}
          </h1>
          <p className="m-0 text-sm" style={{ color: "var(--muted)" }}>
            {isSignup
              ? "Bring your papers, evidence and research questions together."
              : "Access your research projects, paper library, and verified tables."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border px-3.5 py-2.5 text-xs font-medium"
              style={{
                borderColor: "#d97777",
                backgroundColor: "color-mix(in srgb, #dc2626 10%, var(--surface))",
                color: "#b91c1c",
              }}
            >
              {error}
            </div>
          )}

          {isSignup && (
            <div className="mt-5 grid gap-1.5">
              <label htmlFor="name" className="text-xs font-semibold">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--bg)",
                  color: "var(--text)",
                }}
              />
            </div>
          )}

          <div className="mt-4 grid gap-1.5">
            <label htmlFor="email" className="text-xs font-semibold">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="researcher@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--bg)",
                color: "var(--text)",
              }}
            />
          </div>

          <div className="mt-4 grid gap-1.5">
            <label htmlFor="password" className="text-xs font-semibold">
              Password
            </label>
            <div className="flex gap-2">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "At least 8 characters" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isSignup ? 8 : 1}
                className="min-w-0 flex-1 rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--bg)",
                  color: "var(--text)",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="rounded-lg border px-3 py-2 text-xs font-semibold"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rd-btn-primary mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold"
          >
            {submitting
              ? isSignup
                ? "Creating account..."
                : "Signing in..."
              : isSignup
                ? "Create account"
                : "Sign in"}
          </button>

          <p className="mt-5 text-center text-xs" style={{ color: "var(--muted)" }}>
            {isSignup ? "Already have an account? " : "Don't have an account yet? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-semibold underline-offset-2 hover:underline"
              style={{ color: "var(--green2)" }}
            >
              {isSignup ? "Log in" : "Create one"}
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
