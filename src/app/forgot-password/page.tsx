"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { AuthCard, AuthLayout, authLinkClass } from "@/app/components/AuthLayout";
import { authApi } from "@/lib/api/endpoints";
import { EMAIL_RE } from "@/lib/passwordRules";
import { Alert, Button, Input } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email.trim())) {
      setFieldError("Enter a valid email address");
      return;
    }
    setFieldError("");
    setLoading(true);
    const res = await authApi.forgotPassword(email.trim());
    setLoading(false);
    // The server answers the same way whether or not the email exists;
    // only show an error for network / rate-limit problems.
    if (!res.success && (res.status === undefined || res.status === 429 || res.status >= 500)) {
      setError(res.error);
      return;
    }
    setSent(true);
  }

  return (
    <AuthLayout>
      <AuthCard title="Forgot password?" subtitle="Enter your email and we will send you a reset link.">
        {sent ? (
          <div className="text-center">
            <MailCheck className="mx-auto mb-3 h-10 w-10 text-primary-700 dark:text-primary-350" aria-hidden="true" />
            <Alert tone="success">
              If an account exists for {email.trim()}, a password reset link has been sent. The link expires in 15
              minutes.
            </Alert>
            <Link href="/login" className={`mt-6 inline-block text-sm ${authLinkClass}`}>
              Back to log in
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-4">
                <Alert>{error}</Alert>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                error={fieldError}
              />
              <Button type="submit" loading={loading} className="w-full">
                {loading ? "Sending" : "Send reset link"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Remembered it?{" "}
              <Link href="/login" className={authLinkClass}>
                Log in
              </Link>
            </p>
          </>
        )}
      </AuthCard>
    </AuthLayout>
  );
}
