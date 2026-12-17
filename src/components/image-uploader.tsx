"use client";

import { useState } from "react";
import { Upload, Loader2, CheckCircle2, Image as ImageIcon } from "lucide-react";

export function ImageUploader({
  value,
  onChange,
  label = "Upload Image (Vercel Blob)",
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
      } else {
        onChange(data.url);
      }
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10">
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
          ) : (
            <Upload className="h-3.5 w-3.5 text-sky-400" />
          )}
          <span>{uploading ? "Uploading..." : label}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={uploading}
          />
        </label>

        {value && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Image attached
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL..."
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      {value && (
        <img
          src={value}
          alt="Preview"
          className="h-28 w-full rounded-xl border border-white/10 object-cover"
        />
      )}

      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
