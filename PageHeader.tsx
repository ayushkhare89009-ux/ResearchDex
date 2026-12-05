import React from "react";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: PageHeaderProps) {
  return (
    <div className="mb-7 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
      <div>
        <div
          className="text-[11px] font-bold tracking-[1.4px] uppercase"
          style={{ color: "var(--muted)" }}
        >
          {eyebrow}
        </div>
        <h1 className="mt-1.5 mb-1.5 text-[29px] leading-tight font-semibold tracking-[-1px]">
          {title}
        </h1>
        <p className="m-0 text-sm" style={{ color: "var(--muted)" }}>
          {description}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
