import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to MK Volunteers: notes, lectures, quizzes and mentoring for classes 9 to 12.",
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
