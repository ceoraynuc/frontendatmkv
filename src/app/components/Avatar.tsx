"use client";

import { useAuth } from "@/lib/auth";

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-12 w-12 text-base",
  lg: "h-24 w-24 text-2xl",
} as const;

export type AvatarSize = keyof typeof SIZES;

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

/** Photo if there is one, otherwise the person's initials. */
export function Avatar({ name, src, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-700 font-semibold text-white dark:bg-primary-350 dark:text-gray-900 ${SIZES[size]} ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed storage URLs change, next/image would need remote config
        <img src={src} alt={`${name}'s profile photo`} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}

/** Avatar of the signed-in user (updates when the profile changes). */
export function CurrentUserAvatar({ size, className }: { size?: AvatarSize; className?: string }) {
  const { user } = useAuth();
  return <Avatar name={user?.name ?? "?"} src={user?.avatarUrl ?? null} size={size} className={className} />;
}
