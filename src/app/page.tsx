"use client";

import Image from "next/image";
import { ArrowRight, BookOpen, FileQuestion, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ButtonLink } from "@/components/ui";

const FEATURES = [
  { icon: BookOpen, title: "Notes and lectures", text: "Chapter-by-chapter notes, book summaries and video lectures." },
  { icon: FileQuestion, title: "Quizzes", text: "Check what you learned and see your progress over time." },
  { icon: Users, title: "Volunteer support", text: "Ask questions and get answers from volunteer teachers." },
];

export default function Home() {
  const { status } = useAuth();

  return (
    <main className="flex min-h-screen flex-col bg-white dark:bg-[#0d1117]">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <Image src="/Mkv_Logo.png" alt="MK Volunteers" width={180} height={144} className="h-auto w-40 rounded-xl" priority />
        <h1 className="mt-8 text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl">
          Free education for <span className="text-primary-700 dark:text-primary-350">every student</span>
        </h1>
        <p className="mt-4 max-w-xl text-lg text-gray-600 dark:text-gray-300">
          MK Volunteers brings notes, lectures, quizzes and mentoring to students in classes 9 to 12 — regardless of
          background or location.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {status === "authenticated" ? (
            <ButtonLink href="/dashboard" size="lg" icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              Go to dashboard
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" size="lg">
                Log in
              </ButtonLink>
              <ButtonLink href="/register" size="lg" variant="secondary">
                Create account
              </ButtonLink>
            </>
          )}
        </div>

        <div className="mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#161b22]"
            >
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{text}</p>
            </div>
          ))}
        </div>
      </div>
      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500 dark:border-white/[0.08] dark:text-gray-400">
        We are the agents of positive change
      </footer>
    </main>
  );
}
