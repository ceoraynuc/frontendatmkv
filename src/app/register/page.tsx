"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCard, AuthLayout, authLinkClass } from "@/app/components/AuthLayout";
import { authApi } from "@/lib/api/endpoints";
import { homeFor, useAuth } from "@/lib/auth";
import { EMAIL_RE, passwordProblem } from "@/lib/passwordRules";
import { Alert, Button, Input, Select } from "@/components/ui";

type Field = "name" | "email" | "password" | "confirm";

export default function RegisterPage() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", grade: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && user) router.replace(homeFor(user.role));
  }, [status, user, router]);

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  function validate() {
    const e: Partial<Record<Field, string>> = {};
    if (!form.name.trim()) e.name = "Enter your name";
    else if (form.name.trim().length > 100) e.name = "Name is too long";
    if (!EMAIL_RE.test(form.email.trim())) e.email = "Enter a valid email address";
    const pw = passwordProblem(form.password);
    if (pw) e.password = pw;
    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    return e;
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const fieldErrors = validate();
    setErrors(fieldErrors);
    setError("");
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    const res = await authApi.register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      grade: form.grade || undefined,
    });
    setLoading(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.replace(homeFor(res.data.user.role));
  }

  return (
    <AuthLayout>
      <AuthCard title="Create your account" subtitle="Join MK Volunteers and start learning for free">
        {error && (
          <div className="mb-4">
            <Alert>{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Full name"
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => set("name")(e.target.value)}
            error={errors.name}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            placeholder="you@example.com"
            error={errors.email}
          />
          <Select label="Class (optional)" value={form.grade} onChange={(e) => set("grade")(e.target.value)}>
            <option value="">Select your class</option>
            <option value="9">Class 9</option>
            <option value="10">Class 10</option>
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </Select>
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            value={form.password}
            onChange={(e) => set("password")(e.target.value)}
            hint="At least 8 characters, with a letter and a number."
            error={errors.password}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            value={form.confirm}
            onChange={(e) => set("confirm")(e.target.value)}
            error={errors.confirm}
          />

          <Button type="submit" loading={loading} className="w-full">
            {loading ? "Creating account" : "Sign up"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          Volunteers get their accounts from an admin.
        </p>
        <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className={authLinkClass}>
            Log in
          </Link>
        </p>
      </AuthCard>
    </AuthLayout>
  );
}
