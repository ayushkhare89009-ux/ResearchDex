"use client";

import { EmptyStatePanel } from "@/components/EmptyStatePanel";
import { PageHeader } from "@/components/PageHeader";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function ComparisonPage() {
  return (
    <WorkspaceShell>
      <PageHeader
        eyebrow="Workspace / Analysis"
        title="Comparison"
        description="Compare extracted research fields side by side, with every claim linked to its exact PDF page and quote."
      />
      <EmptyStatePanel
        badge="Awaiting papers"
        title="No extracted comparison data available"
        description="Once papers are parsed and extracted, every row in this comparison matrix will display Research Question, Method, Dataset, Metrics, Limitations, and Future Work alongside a Verified or Unverified source badge."
        details={[
          "Per-paper isolated LLM extraction",
          "Strict Pydantic JSON schema validation",
          "Exact string-match quote verification",
          "Click-to-source PDF page inspection",
        ]}
      />
    </WorkspaceShell>
  );
}
