"use client";

import { useState } from "react";
import { userApi } from "@/lib/api/endpoints";
import type { NotificationPrefs } from "@/lib/api/types";
import { useApi } from "@/lib/useApi";
import { Button, ButtonLink, Card, CardHeader, Checkbox, ErrorState, LoadingState, PageHeader, useToast } from "@/components/ui";

const DEFAULTS: NotificationPrefs = {
  email: false,
  newLecture: true,
  newQuiz: true,
  announcements: true,
  questionAnswered: true,
};

const OPTIONS: { key: Exclude<keyof NotificationPrefs, "email">; label: string; description: string }[] = [
  { key: "newLecture", label: "New lectures and notes", description: "When a video or resource is added to your subjects." },
  { key: "newQuiz", label: "New quizzes", description: "When a quiz is published for your subjects." },
  { key: "announcements", label: "Announcements", description: "News from the MK Volunteers team." },
  { key: "questionAnswered", label: "Answers to my questions", description: "When a volunteer replies to you." },
];

function PrefsForm({ initial }: { initial: NotificationPrefs }) {
  const toast = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>(initial);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await userApi.update({ notificationPrefs: prefs });
    setSaving(false);
    if (res.success) toast("Notification settings saved");
    else toast(res.error, "error");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="What to notify me about" description="These show up under the bell icon." />
        <div className="space-y-4">
          {OPTIONS.map((o) => (
            <Checkbox
              key={o.key}
              label={o.label}
              description={o.description}
              checked={prefs[o.key]}
              onChange={(e) => setPrefs((p) => ({ ...p, [o.key]: e.target.checked }))}
            />
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Email" />
        <Checkbox
          label="Also send me these by email"
          description="Only for the notifications you turned on above."
          checked={prefs.email}
          onChange={(e) => setPrefs((p) => ({ ...p, email: e.target.checked }))}
        />
      </Card>
      <div className="flex justify-end gap-2">
        <ButtonLink href="/dashboard/settings" variant="ghost">
          Back
        </ButtonLink>
        <Button onClick={save} loading={saving}>
          {saving ? "Saving" : "Save"}
        </Button>
      </div>
    </div>
  );
}

export default function NotificationSettingsPage() {
  const { data, error, loading, reload } = useApi(() => userApi.me(), []);
  return (
    <div>
      <PageHeader title="Notification settings" />
      {loading && !data && <LoadingState rows={2} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && <PrefsForm key={data.id} initial={{ ...DEFAULTS, ...(data.notificationPrefs ?? {}) }} />}
    </div>
  );
}
