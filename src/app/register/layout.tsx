import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free MK Volunteers account as a student or volunteer.",
  alternates: { canonical: "/register" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
