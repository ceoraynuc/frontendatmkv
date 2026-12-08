"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AuthCard, AuthLayout, authLinkClass } from "@/app/components/AuthLayout";
import { authApi } from "@/lib/api/endpoints";
import { passwordProblem } from "@/lib/passwordRules";
import { Alert, Button, ButtonLink, Input, Spinner } from "@/components/ui";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <AuthCard title="Reset password">
        <Alert>This reset link is missing its token. Ask for a new link.</Alert>
        <Link href="/forgot-password" className={`mt-6 inline-block text-sm ${authLinkClass}`}>
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    const pw = passwordProblem(password);
    if (pw) fieldErrors.password = pw;
    if (confirm !== password) fieldErrors.confirm = "Passwords do not match";
    setErrors(fieldErrors);
    setError("");
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    const res = await authApi.resetPassword(token, password);
    setLoading(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <AuthCard title="Password changed">
        <div className="text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-primary-700 dark:text-primary-350" aria-hidden="true" />
          <p className="mb-6 text-gray-600 dark:text-gray-300">
            Your password has been reset. For your safety you have been signed out on all devices.
          </p>
          <ButtonLink href="/login" className="w-full">
            Log in
          </ButtonLink>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set a new password" subtitle="Choose a password you have not used before.">
      {error && (
        <div className="mb-4">
          <Alert>
            {error}{" "}
            <Link href="/forgot-password" className="underline">
              Request a new link
            </Link>
          </Alert>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters, with a letter and a number."
          error={errors.password}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" loading={loading} className="w-full">
          {loading ? "Saving" : "Reset password"}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<Spinner label="Loading" />}>
        <ResetForm />
      </Suspense>
    </AuthLayout>
  );
}
