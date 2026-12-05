import React from "react";

interface EmptyStatePanelProps {
  badge: string;
  title: string;
  description: string;
  details: string[];
  action?: React.ReactNode;
}

export function EmptyStatePanel({
  badge,
  title,
  description,
  details,
  action,
}: EmptyStatePanelProps) {
  return (
    <section className="rd-card p-8 md:p-10">
      <span
        className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold"
        style={{
          backgroundColor: "var(--surface2)",
          color: "var(--purple)",
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: "var(--purple)" }}
        />
        {badge}
      </span>

      <h2 className="mt-4 mb-2 text-lg font-semibold tracking-tight">{title}</h2>
      <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
        {description}
      </p>

      {details.length > 0 && (
        <ul
          className="mt-5 grid gap-2 rounded-lg p-4 text-xs sm:grid-cols-2"
          style={{
            backgroundColor: "var(--surface2)",
            color: "var(--muted)",
          }}
        >
          {details.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span style={{ color: "var(--green2)" }}>•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  );
}
