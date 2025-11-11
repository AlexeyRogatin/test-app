import { getTestBySlug } from "@/lib/testService";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import TestForm from "../TestForm";
import { authOptions } from "@/app/api/auth/authOptions";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TestOverviewPage({ params }: PageProps) {
  const { slug } = await params;
  const test = await getTestBySlug(slug);
  const session = await getServerSession(authOptions);

  console.log(test?.author.id);
  console.log(session);

  if (!test) {
    notFound();
  }

  if (test?.author.id !== session?.user.id) {
    notFound();
  }

  return <TestForm mode="edit" test={test} />;
}
