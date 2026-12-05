"use client";

import React, { useState } from "react";
import { ApiError, createProject, type Project } from "@/lib/api";

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project: Project) => void;
}

export function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: CreateProjectModalProps) {
  const [name, setName] = useState("");
  const [researchTopic, setResearchTopic] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Project name must be at least 2 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createProject({
        name: name.trim(),
        research_topic: researchTopic.trim() || undefined,
        description: description.trim() || undefined,
      });
      setName("");
      setResearchTopic("");
      setDescription("");
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to create project. Check that the backend is running.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 grid place-items-center bg-[#07110d]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      <div className="rd-card w-full max-w-[520px] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div
              className="text-[11px] font-bold tracking-[1.4px] uppercase"
              style={{ color: "var(--muted)" }}
            >
              New investigation
            </div>
            <h2
              id="create-project-title"
              className="mt-1 mb-0 text-lg font-semibold tracking-tight"
            >
              Create Project
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="grid h-9 w-9 place-items-center rounded-lg border text-lg"
            style={{ borderColor: "var(--line)", color: "var(--muted)" }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border px-3.5 py-2.5 text-xs font-medium"
              style={{
                borderColor: "#d97777",
                backgroundColor:
                  "color-mix(in srgb, #dc2626 10%, var(--surface))",
                color: "#b91c1c",
              }}
            >
              {error}
            </div>
          )}

          <div className="grid gap-1.5">
            <label htmlFor="project-name" className="text-xs font-semibold">
              Project name
            </label>
            <input
              id="project-name"
              type="text"
              required
              placeholder="e.g. Retrieval-Augmented Generation Survey"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--bg)",
                color: "var(--text)",
              }}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="research-topic" className="text-xs font-semibold">
              Research topic
            </label>
            <input
              id="research-topic"
              type="text"
              placeholder="e.g. Hallucination mitigation in clinical NLP"
              value={researchTopic}
              onChange={(e) => setResearchTopic(e.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--bg)",
                color: "var(--text)",
              }}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="project-desc" className="text-xs font-semibold">
              Description
            </label>
            <textarea
              id="project-desc"
              rows={3}
              placeholder="Scope, inclusion criteria, or key research questions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-y rounded-lg border px-3 py-2.5 text-sm outline-none"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--bg)",
                color: "var(--text)",
              }}
            />
          </div>

          <div className="mt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border px-4 py-2 text-[13px] font-semibold"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--surface)",
                color: "var(--text)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rd-btn-primary rounded-lg px-4 py-2 text-[13px] font-semibold"
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
