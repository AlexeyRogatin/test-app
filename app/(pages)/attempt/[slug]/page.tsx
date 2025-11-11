import { notFound } from "next/navigation";
import TestAttemptClient from "./TestAttemptClient";
import { getTestBySlug } from "@/lib/testService";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TestAttemptPage({ params }: PageProps) {
  const { slug } = await params;
  const test = await getTestBySlug(slug);

  if (!test || test.status !== "PUBLISHED") {
    notFound();
  }

  return <TestAttemptClient test={test} />;
}
