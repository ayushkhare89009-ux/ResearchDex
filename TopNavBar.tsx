"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/components/ThemeProvider";

const NAV_ITEMS = [
  { label: "Overview", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Papers", href: "/papers" },
  { label: "Comparison", href: "/comparison" },
  { label: "Research Gaps", href: "/gaps" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header
      className="sticky top-0 z-20 border-b backdrop-blur-md"
      style={{
        borderColor: "var(--line)",
        backgroundColor: "color-mix(in srgb, var(--bg) 92%, transparent)",
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3 md:h-[76px] md:flex-nowrap md:px-10 md:py-0">
        <Link
          href={user ? "/" : "/login"}
          className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight whitespace-nowrap"
          style={{ color: "var(--text)" }}
        >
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
        </Link>

        {user && (
          <nav
            aria-label="Primary navigation"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-1 md:order-none md:w-auto md:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? "var(--surface2)" : "transparent",
                    color: active ? "var(--text)" : "var(--muted)",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title="Toggle theme"
            className="grid h-[38px] w-[38px] place-items-center rounded-lg border text-base transition-colors"
            style={{
              borderColor: "var(--line)",
              color: "var(--muted)",
              backgroundColor: "transparent",
            }}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>

          {!loading && user ? (
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium"
                style={{
                  borderColor: "var(--line)",
                  color: "var(--text)",
                  backgroundColor: "var(--surface)",
                }}
              >
                <span
                  className="grid h-[25px] w-[25px] place-items-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--sand)",
                    color: "#35433b",
                  }}
                >
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {user.name}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors hover:opacity-85 disabled:opacity-60"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              >
                {loggingOut ? "Signing out..." : "Log out"}
              </button>
            </div>
          ) : !loading ? (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--surface)",
                  color: "var(--text)",
                }}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rd-btn-primary rounded-lg px-3.5 py-2 text-[13px] font-semibold"
              >
                Sign up
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
