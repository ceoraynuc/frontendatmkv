"use client";

import { useState, type FormEvent } from "react";
import { Save, Settings } from "lucide-react";
import { Alert, Button, Card, CardHeader, Checkbox, ErrorState, Input, LoadingState, PageHeader, useToast } from "@/components/ui";
import { adminApi } from "@/lib/api/endpoints";
import type { PlatformSettings } from "@/lib/api/types";
import { useApi } from "@/lib/useApi";

function SettingsForm({ initial, onSaved }: { initial: PlatformSettings; onSaved: (s: PlatformSettings) => void }) {
  const toast = useToast();
  const [values, setValues] = useState<PlatformSettings>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const changed = (Object.keys(values) as (keyof PlatformSettings)[]).filter((k) => values[k] !== initial[k]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!values.siteName.trim()) return setError("Site name is required");
    if (!Number.isInteger(values.defaultQuizAttempts) || values.defaultQuizAttempts < 0 || values.defaultQuizAttempts > 100) {
      return setError("Default quiz attempts must be a whole number from 0 to 100");
    }
    if (!Number.isFinite(values.maxUploadMb) || values.maxUploadMb < 1 || values.maxUploadMb > 100) {
      return setError("Maximum upload size must be between 1 and 100 MB");
    }
    if (values.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.supportEmail)) {
      return setError("Support email is not valid");
    }
    if (changed.length === 0) return;
    const patch: Partial<PlatformSettings> = {};
    for (const k of changed) (patch as Record<string, unknown>)[k] = values[k];
    setSaving(true);
    const res = await adminApi.updateSettings(patch);
    setSaving(false);
    if (!res.success) {
      setError(res.error);
      toast(res.error, "error");
      return;
    }
    toast("Settings saved");
    onSaved(values);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {error && <Alert>{error}</Alert>}
      <Card className="space-y-4">
        <CardHeader title="General" icon={<Settings className="h-5 w-5" aria-hidden="true" />} />
        <Input label="Site name" value={values.siteName} onChange={(e) => set("siteName", e.target.value)} maxLength={500} />
        <Input
          label="Support email"
          type="email"
          value={values.supportEmail}
          onChange={(e) => set("supportEmail", e.target.value)}
          hint="Shown to users who need help. Leave empty to hide."
        />
      </Card>
      <Card className="space-y-4">
        <CardHeader title="Access" />
        <Checkbox
          label="Registration open"
          description="When off, new students cannot sign up. Admins can still create accounts."
          checked={values.registrationOpen}
          onChange={(e) => set("registrationOpen", e.target.checked)}
        />
        <Checkbox
          label="Maintenance mode"
          description="Flag for showing a maintenance notice to users."
          checked={values.maintenanceMode}
          onChange={(e) => set("maintenanceMode", e.target.checked)}
        />
      </Card>
      <Card className="space-y-4">
        <CardHeader title="Content" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Default quiz attempts"
            type="number"
            min={0}
            max={100}
            value={String(values.defaultQuizAttempts)}
            onChange={(e) => set("defaultQuizAttempts", Number(e.target.value))}
            hint="0 = unlimited"
          />
          <Input
            label="Maximum upload size (MB)"
            type="number"
            min={1}
            max={100}
            value={String(values.maxUploadMb)}
            onChange={(e) => set("maxUploadMb", Number(e.target.value))}
            hint="The server limit is set by UPLOAD_MAX_MB"
          />
        </div>
      </Card>
      <Button type="submit" loading={saving} disabled={changed.length === 0} icon={<Save className="h-4 w-4" aria-hidden="true" />}>
        {changed.length === 0 ? "No changes" : `Save ${changed.length} change${changed.length === 1 ? "" : "s"}`}
      </Button>
    </form>
  );
}

export default function AdminSettingsPage() {
  const settings = useApi(() => adminApi.settings(), []);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Platform settings" />
      {settings.loading ? (
        <LoadingState rows={3} label="Loading settings" />
      ) : settings.error || !settings.data ? (
        <ErrorState message={settings.error ?? "Could not load settings"} onRetry={settings.reload} />
      ) : (
        <SettingsForm
          key={JSON.stringify(settings.data)}
          initial={settings.data}
          onSaved={(s) => settings.setData(() => s)}
        />
      )}
    </div>
  );
}
