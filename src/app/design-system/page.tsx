"use client";

import { useState } from "react";
import { BookOpen, Flame, Plus, Trophy } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Spinner,
  StatTile,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";

const greens = ["50", "100", "200", "300", "350", "400", "500", "600", "700", "800", "900", "950"];
const grays = ["50", "100", "200", "300", "500", "700", "800", "900"];

// Static class names so Tailwind generates them.
const greenClass: Record<string, string> = {
  "50": "bg-primary-50", "100": "bg-primary-100", "200": "bg-primary-200", "300": "bg-primary-300",
  "350": "bg-primary-350", "400": "bg-primary-400", "500": "bg-primary-500", "600": "bg-primary-600",
  "700": "bg-primary-700", "800": "bg-primary-800", "900": "bg-primary-900", "950": "bg-primary-950",
};
const grayClass: Record<string, string> = {
  "50": "bg-gray-50", "100": "bg-gray-100", "200": "bg-gray-200", "300": "bg-gray-300",
  "500": "bg-gray-500", "700": "bg-gray-700", "800": "bg-gray-800", "900": "bg-gray-900",
};

export default function DesignSystemPage() {
  const [tab, setTab] = useState<"one" | "two">("one");
  const [open, setOpen] = useState(false);
  const toast = useToast();

  return (
    <div className="mx-auto max-w-5xl space-y-12 bg-white p-6 dark:bg-[#0d1117] md:p-10">
      <PageHeader
        title="MKV Portal — Design System"
        description="Green and white. White surfaces, primary green for actions and progress, gray for text and borders."
      />

      <section>
        <h2 className="mb-4 text-xl font-semibold text-gray-800 dark:text-gray-100">Green (primary)</h2>
        <div className="grid grid-cols-4 gap-4 sm:grid-cols-6">
          {greens.map((g) => (
            <div key={g} className="text-center">
              <div className={`${greenClass[g]} h-14 w-full rounded-lg border border-gray-200 dark:border-white/[0.08]`} />
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">primary-{g}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          primary-700 on white is the main action color (contrast 7.2:1). Use primary-350 for accents in dark mode.
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-gray-800 dark:text-gray-100">Neutrals (text and borders only)</h2>
        <div className="grid grid-cols-4 gap-4 sm:grid-cols-8">
          {grays.map((g) => (
            <div key={g} className="text-center">
              <div className={`${grayClass[g]} h-14 w-full rounded-lg border border-gray-200 dark:border-white/[0.08]`} />
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">gray-{g}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button icon={<Plus className="h-4 w-4" aria-hidden="true" />}>With icon</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Cards and stats</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile label="Day streak" value={7} icon={<Flame className="h-5 w-5" aria-hidden="true" />} />
          <StatTile label="Chapters done" value="12/40" icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} />
          <StatTile label="Average score" value="84%" icon={<Trophy className="h-5 w-5" aria-hidden="true" />} />
        </div>
        <Card>
          <CardHeader title="Physics" description="Class 9-10" action={<Badge>In progress</Badge>} />
          <ProgressBar value={62} label="Chapters completed" showValue />
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Approved</Badge>
          <Badge tone="gray">Draft</Badge>
          <Badge tone="amber">Pending</Badge>
          <Badge tone="red">Rejected</Badge>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100 sm:col-span-2">Form fields</h2>
        <Input label="Email" type="email" placeholder="you@example.com" hint="We never share your email." />
        <Input label="With error" defaultValue="nope" error="Enter a valid email address" />
        <Select label="Grade" defaultValue="9">
          <option value="9">Class 9</option>
          <option value="10">Class 10</option>
        </Select>
        <Textarea label="Bio" placeholder="A few words about you" />
        <Checkbox label="Email me about new quizzes" description="You can change this any time." defaultChecked />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Tabs, modal and toast</h2>
        <Tabs
          label="Example tabs"
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "one", label: "Available", count: 3 },
            { key: "two", label: "Completed", count: 5 },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            Open modal
          </Button>
          <Button variant="secondary" onClick={() => toast("Profile saved")}>
            Show toast
          </Button>
          <Button variant="secondary" onClick={() => toast("Could not save", "error")}>
            Show error toast
          </Button>
        </div>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Submit quiz?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setOpen(false)}>Submit</Button>
            </>
          }
        >
          <p className="text-gray-600 dark:text-gray-300">You answered 8 of 10 questions.</p>
        </Modal>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Loading, empty and error states</h2>
        <Spinner />
        <LoadingState rows={2} />
        <EmptyState title="No quizzes yet" description="New quizzes will show up here." />
        <ErrorState message="Could not load your subjects." onRetry={() => toast("Retrying")} />
        <Alert tone="success">Password changed.</Alert>
      </section>
    </div>
  );
}
