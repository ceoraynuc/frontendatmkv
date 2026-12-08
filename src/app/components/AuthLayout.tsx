import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white dark:bg-[#0d1117]">
      {/* Left panel — large screens only */}
      <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-primary-700 px-12 pb-28 pt-12 text-center dark:bg-[#161b22] lg:flex lg:w-1/2">
        <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="200" cy="200" r="180" fill="#ffffff" opacity="0.06" />
          <circle cx="200" cy="200" r="130" fill="#ffffff" opacity="0.05" />
        </svg>

        <div className="relative aspect-[1200/1309] w-52 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-white/20 xl:w-60">
          <Image
            src="/mkv-hands.png"
            alt="MK Volunteers — two hands reaching towards each other"
            width={1200}
            height={1309}
            className="h-full w-full object-cover"
            priority
          />
        </div>

        <div className="relative mt-8">
          <h2 className="text-4xl font-extrabold tracking-wide text-white">MK VOLUNTEERS</h2>
          <p className="mx-auto mt-3 max-w-sm text-sm text-primary-100">
            Free, high-quality education — for every student, regardless of background or location.
          </p>
        </div>

        <p className="absolute bottom-10 left-12 right-12 text-lg font-semibold tracking-wide text-primary-100">
          We are the agents of positive change
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10">
        <Link href="/" className="mb-4 flex flex-col items-center text-center lg:hidden" aria-label="MK Volunteers home">
          <Image src="/Mkv_Logo.png" alt="MK Volunteers" width={150} height={120} className="h-auto w-28 rounded-lg" priority />
          <span className="mt-2 text-xs text-gray-500 dark:text-gray-400">We are the agents of positive change</span>
        </Link>
        {children}
      </div>
    </div>
  );
}

/** White card that holds an auth form. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-white/[0.08] dark:bg-[#161b22] dark:shadow-none">
      <h1 className="mb-1 text-2xl font-bold text-primary-700 dark:text-primary-350">{title}</h1>
      {subtitle && <p className="mb-6 text-gray-500 dark:text-gray-400">{subtitle}</p>}
      {children}
    </div>
  );
}

export const authLinkClass = "font-medium text-primary-700 hover:underline dark:text-primary-350";
