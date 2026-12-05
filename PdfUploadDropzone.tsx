"use client";

import React, { useRef, useState } from "react";
import { ApiError, uploadProjectPapers, type Paper } from "@/lib/api";

interface PdfUploadDropzoneProps {
  projectId: string;
  projectName?: string;
  onUploaded: (papers: Paper[]) => void;
}

export function PdfUploadDropzone({
  projectId,
  projectName,
  onUploaded,
}: PdfUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setSuccessMessage(null);

    const files = Array.from(fileList);
    const nonPdf = files.find(
      (file) => !file.name.toLowerCase().endsWith(".pdf")
    );
    if (nonPdf) {
      setError(`"${nonPdf.name}" is not a PDF file. Only .pdf files are supported.`);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadProjectPapers(projectId, files);
      setSuccessMessage(
        `Uploaded ${uploaded.length} ${uploaded.length === 1 ? "paper" : "papers"} successfully.`
      );
      onUploaded(uploaded);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to upload PDFs. Check that the backend is running.");
      }
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  return (
    <div className="grid gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className="rounded-xl border-[1.5px] border-dashed p-8 text-center transition-colors"
        style={{
          borderColor: dragging ? "var(--green2)" : "var(--line)",
          backgroundColor: dragging ? "var(--surface2)" : "var(--surface)",
        }}
      >
        <div className="text-2xl" style={{ color: "var(--green2)" }}>
          ⇧
        </div>
        <h3 className="mt-2 mb-1 text-[15px] font-semibold">
          {uploading ? "Uploading research papers..." : "Drop research PDFs here"}
        </h3>
        <p className="mb-4 text-xs" style={{ color: "var(--muted)" }}>
          {projectName
            ? `Upload one or more PDF files to "${projectName}".`
            : "PDF files only · Multi-file upload supported."}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          hidden
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="rd-btn-primary rounded-lg px-4 py-2 text-[13px] font-semibold"
        >
          {uploading ? "Uploading..." : "Upload PDFs"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border px-3.5 py-2.5 text-xs font-medium"
          style={{
            borderColor: "#d97777",
            backgroundColor: "color-mix(in srgb, #dc2626 10%, var(--surface))",
            color: "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border px-3.5 py-2.5 text-xs font-medium"
          style={{
            borderColor: "var(--green2)",
            backgroundColor: "var(--surface2)",
            color: "var(--green2)",
          }}
        >
          {successMessage}
        </div>
      )}
    </div>
  );
}
