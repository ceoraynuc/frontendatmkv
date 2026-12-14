"use client";

import { PageHeader } from "@/components/ui";
import { QuizBuilder } from "../QuizBuilder";

export default function NewQuizPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New quiz" description="Students of the subject are notified when a published quiz is created." />
      <QuizBuilder />
    </div>
  );
}
