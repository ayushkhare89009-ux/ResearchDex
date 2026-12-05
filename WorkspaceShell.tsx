"use client";

import { useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { TopNavBar } from "@/components/TopNavBar";
import { useAuth } from "@/lib/auth-context";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen">
        <TopNavBar />
        <main className="mx-auto max-w-[1440px] px-5 py-12 md:px-10">
          <div
            className="rd-card flex flex-col items-center justify-center gap-3 p-12 text-center"
            role="status"
          >
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "var(--green2)", borderTopColor: "transparent" }}
            />
            <p className="text-sm font-medium" style={{ color: "var(--muted)" }}>
              {loading ? "Verifying your session..." : "Redirecting to login..."}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <TopNavBar />
      <main className="mx-auto max-w-[1440px] px-5 pt-9 pb-16 md:px-10">
        {children}
      </main>
    </div>
  );
}
