"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AvatarUpload } from "@/app/components/AvatarUpload";
import { subjectsApi, userApi } from "@/lib/api/endpoints";
import type { Profile } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Checkbox,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";

function SubjectPicker({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const { data, error, loading, reload } = useApi(() => subjectsApi.list({ limit: 100 }), []);
  if (loading && !data) return <LoadingState rows={1} label="Loading subjects" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data || data.items.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No subjects are available yet.</p>;
  }
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <fieldset>
      <legend className="sr-only">Subjects</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.items.map((s) => (
          <Checkbox
            key={s.id}
            label={s.name}
            description={`Class ${s.grade}`}
            checked={selected.includes(s.id)}
            onChange={() => toggle(s.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}

function EditForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const toast = useToast();
  const { updateUser } = useAuth();
  const isStudent = profile.role === "student";

  const [form, setForm] = useState({
    name: profile.name,
    grade: profile.grade ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    bio: profile.bio ?? "",
  });
  const [subjects, setSubjects] = useState<string[]>(profile.enrolledSubjects);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; bio?: string }>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!form.name.trim()) fieldErrors.name = "Enter your name";
    if (form.phone && !/^[0-9+\-() ]*$/.test(form.phone)) fieldErrors.phone = "Use digits, spaces, + - ( ) only";
    if (form.bio.length > 1000) fieldErrors.bio = "Bio must be at most 1000 characters";
    setErrors(fieldErrors);
    setError("");
    if (Object.keys(fieldErrors).length) return;

    setSaving(true);
    const res = await userApi.update({
      name: form.name.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      bio: form.bio.trim(),
      ...(isStudent ? { grade: form.grade, enrolledSubjects: subjects } : {}),
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    updateUser({ name: res.data.name, avatarUrl: avatarUrl ?? res.data.avatarUrl });
    toast("Profile saved");
    router.push("/dashboard/profile");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {error && <Alert>{error}</Alert>}

      <Card>
        <CardHeader title="Profile photo" />
        <AvatarUpload
          name={form.name || profile.name}
          value={avatarUrl}
          onUploaded={(url) => {
            setAvatarUrl(url);
            updateUser({ avatarUrl: url });
            toast("Photo updated");
          }}
        />
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <CardHeader title="About you" />
        </div>
        <Input label="Full name" value={form.name} onChange={(e) => set("name")(e.target.value)} error={errors.name} maxLength={100} />
        <Input label="Email" value={profile.email} disabled hint="Contact an admin to change your email." />
        {isStudent && (
          <Select label="Class" value={form.grade} onChange={(e) => set("grade")(e.target.value)}>
            <option value="">Not set</option>
            <option value="9">Class 9</option>
            <option value="10">Class 10</option>
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </Select>
        )}
        <Input
          label="Phone"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={(e) => set("phone")(e.target.value)}
          error={errors.phone}
          maxLength={30}
        />
        <Input label="City" autoComplete="address-level2" value={form.city} onChange={(e) => set("city")(e.target.value)} maxLength={80} />
        <div className="sm:col-span-2">
          <Textarea
            label="Bio"
            value={form.bio}
            onChange={(e) => set("bio")(e.target.value)}
            error={errors.bio}
            hint={`${form.bio.length}/1000`}
            maxLength={1000}
          />
        </div>
      </Card>

      {isStudent && (
        <Card>
          <CardHeader
            title="My subjects"
            description="Pick the subjects you study. Leave all unticked to see every subject."
          />
          <SubjectPicker selected={subjects} onChange={setSubjects} />
        </Card>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <ButtonLink href="/dashboard/profile" variant="ghost">
          Cancel
        </ButtonLink>
        <Button type="submit" loading={saving}>
          {saving ? "Saving" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

export default function EditProfilePage() {
  const { data, error, loading, reload } = useApi(() => userApi.me(), []);
  return (
    <div>
      <PageHeader title="Edit profile" />
      {loading && !data && <LoadingState label="Loading your profile" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && <EditForm key={data.id} profile={data} />}
    </div>
  );
}
