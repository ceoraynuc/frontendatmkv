"use client";

import type { ReactNode } from "react";
import { RequireAuth } from "@/lib/auth";

export default function VolunteerLayout({ children }: { children: ReactNode }) {
  return <RequireAuth roles={["volunteer", "admin"]}>{children}</RequireAuth>;
}
