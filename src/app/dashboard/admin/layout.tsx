"use client";

import type { ReactNode } from "react";
import { RequireAuth } from "@/lib/auth";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RequireAuth roles={["admin"]}>{children}</RequireAuth>;
}
