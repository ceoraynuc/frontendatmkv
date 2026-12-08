"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthLayout, authLinkClass } from "@/app/components/AuthLayout";
import { authApi } from "@/lib/api/endpoints";
import { homeFor, safeNext, useAuth } from "@/lib/auth";
import { EMAIL_RE } from "@/lib/passwordRules";
import { Alert, Button, Input, Spinner } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const { user, status } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already signed in (or just signed in): go to the right dashboard.
  useEffect(() => {
    if (status === "authenticated" && user) router.replace(next ?? homeFor(user.role));
  }, [status, user, next, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) fieldErrors.email = "Enter a valid email address";
    if (!password) fieldErrors.password = "Enter your password";
    setErrors(fieldErrors);
    setError("");
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    const res = await authApi.login(email.trim(), password);
    setLoading(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.replace(next ?? homeFor(res.data.user.role));
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to continue learning">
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
          error={errors.email}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div className="text-right">
          <Link href="/forgot-password" className={`text-sm ${authLinkClass}`}>
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full">
          {loading ? "Logging in" : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Don&apos;t have an account?{" "}
        <Link href="/register" className={authLinkClass}>
          Sign up
        </Link>
      </p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<Spinner label="Loading" />}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
