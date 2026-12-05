"use client";

import Link from "next/link";
import React, { useState } from "react";
import { ApiError, deletePaper, getPaperFileUrl, type Paper } from "@/lib/api";

interface PaperLibraryListProps {
  papers: Paper[];
  showProjectColumn?: boolean;
  onDeleted: (paperId: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatStatus(status: string): string {
  if (status === "uploaded") return "Uploaded (awaiting extraction)";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function PaperLibraryList({
  papers,
  showProjectColumn = false,
  onDeleted,
}: PaperLibraryListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async (paper: Paper) => {
    setError(null);
    setDeletingId(paper.id);
    try {
      await deletePaper(paper.id);
      onDeleted(paper.id);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to delete paper.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rd-card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="m-0 text-[15px] font-semibold tracking-tight">
          Uploaded papers
        </h2>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ backgroundColor: "var(--surface2)", color: "var(--muted)" }}
        >
          {papers.length} {papers.length === 1 ? "PDF" : "PDFs"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium"
          style={{
            borderColor: "#d97777",
            backgroundColor: "color-mix(in srgb, #dc2626 10%, var(--surface))",
            color: "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      {papers.length === 0 ? (
        <p className="m-0 text-xs" style={{ color: "var(--muted)" }}>
          No PDF papers uploaded yet. Use the upload area above to add source
          papers.
        </p>
      ) : (
        <div className="divide-y" style={{ borderColor: "var(--line)" }}>
          {papers.map((paper) => (
            <div
              key={paper.id}
              className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              style={{ borderColor: "var(--line)" }}
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  {paper.filename}
                </div>
                <div
                  className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs"
                  style={{ color: "var(--muted)" }}
                >
                  <span>{formatFileSize(paper.file_size)}</span>
                  <span>·</span>
                  <span>
                    Uploaded{" "}
                    {new Date(paper.created_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  {showProjectColumn && paper.project_name && (
                    <>
                      <span>·</span>
                      <Link
                        href={`/projects/${paper.project_id}`}
                        className="font-medium underline-offset-2 hover:underline"
                        style={{ color: "var(--green2)" }}
                      >
                        {paper.project_name}
                      </Link>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--surface2)",
                    color: "var(--purple)",
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: "var(--purple)" }}
                  />
                  {formatStatus(paper.status)}
                </span>

                <a
                  href={getPaperFileUrl(paper.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors hover:opacity-85"
                  style={{
                    borderColor: "var(--line)",
                    backgroundColor: "var(--surface)",
                    color: "var(--green2)",
                  }}
                >
                  View PDF
                </a>

                <button
                  type="button"
                  disabled={deletingId === paper.id}
                  onClick={() => void handleDelete(paper)}
                  className="text-xs font-medium underline-offset-2 hover:underline disabled:opacity-50"
                  style={{ color: "var(--muted)" }}
                >
                  {deletingId === paper.id ? "Removing..." : "Remove"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
