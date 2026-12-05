"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { homeFor, useAuth } from "@/lib/auth";
import { Spinner } from "@/components/ui";

/** /dashboard sends each role to its own home page. */
export default function DashboardIndex() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace(homeFor(user.role));
  }, [user, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner label="Opening your dashboard" />
    </div>
  );
}
