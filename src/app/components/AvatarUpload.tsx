"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Camera } from "lucide-react";
import { userApi } from "@/lib/api/endpoints";
import { Button, ProgressBar } from "@/components/ui";
import { Avatar } from "./Avatar";

const MAX_MB = 2;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

interface Props {
  name: string;
  value: string | null;
  /** Called with the new (signed) avatar URL after a successful upload. */
  onUploaded: (avatarUrl: string) => void;
}

export function AvatarUpload({ name, value, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`The photo must be smaller than ${MAX_MB} MB.`);
      return;
    }

    setError("");
    setProgress(0);
    const res = await userApi.uploadAvatar(file, setProgress);
    setProgress(null);
    if (!res.success) {
      setError(res.error);
      return;
    }
    onUploaded(res.data.avatarUrl);
  }

  const uploading = progress !== null;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="group relative h-24 w-24 shrink-0 rounded-full"
        aria-label="Change profile photo"
      >
        <Avatar name={name} src={value} size="lg" className="ring-4 ring-white shadow-md dark:ring-[#0d1117]" />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition group-hover:opacity-100">
          <Camera className="h-6 w-6" aria-hidden="true" />
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} loading={uploading}>
          {uploading ? "Uploading" : "Change photo"}
        </Button>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">JPG, PNG or WebP, up to {MAX_MB} MB.</p>
        {uploading && <ProgressBar value={progress ?? 0} label="Uploading photo" className="mt-2 max-w-xs" />}
        {error && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  );
}
