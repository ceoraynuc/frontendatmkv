"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Bell, ChevronRight, KeyRound, Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/provider";
import { setSession, getAccessToken } from "@/lib/api";
import { userApi } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth";
import { passwordProblem } from "@/lib/passwordRules";
import { Alert, Button, Card, CardHeader, Input, PageHeader, useToast } from "@/components/ui";

function ChangePassword() {
  const toast = useToast();
  const { user } = useAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!form.current) fieldErrors.current = "Enter your current password";
    const pw = passwordProblem(form.next);
    if (pw) fieldErrors.next = pw;
    else if (form.next === form.current) fieldErrors.next = "New password must be different";
    if (form.confirm !== form.next) fieldErrors.confirm = "Passwords do not match";
    setErrors(fieldErrors);
    setError("");
    if (Object.keys(fieldErrors).length) return;

    setSaving(true);
    const res = await userApi.changePassword(form.current, form.next);
    setSaving(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    // Keep this device signed in with the new access token.
    if (user && getAccessToken()) setSession({ user, accessToken: res.data.accessToken });
    setForm({ current: "", next: "", confirm: "" });
    toast("Password changed. Other devices were signed out.");
  }

  return (
    <Card>
      <CardHeader
        title="Change password"
        description="Changing your password signs you out on your other devices."
        icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
      />
      <form onSubmit={handleSubmit} className="max-w-md space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={form.current}
          onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))}
          error={errors.current}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={form.next}
          onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))}
          hint="At least 8 characters, with a letter and a number."
          error={errors.next}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
          error={errors.confirm}
        />
        <Button type="submit" loading={saving}>
          {saving ? "Saving" : "Change password"}
        </Button>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />

      <Link href="/dashboard/settings/notifications" className="block">
        <Card className="flex items-center gap-4 transition hover:border-primary-300 dark:hover:border-primary-350/40">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-gray-800 dark:text-gray-100">Notification settings</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Choose what you hear about and by email.</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400" aria-hidden="true" />
        </Card>
      </Link>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-gray-800 dark:text-gray-100">Appearance</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Currently using {theme === "dark" ? "dark" : "light"} mode.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={toggleTheme}
          icon={theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        >
          Switch to {theme === "dark" ? "light" : "dark"} mode
        </Button>
      </Card>

      <ChangePassword />
    </div>
  );
}
