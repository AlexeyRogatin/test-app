import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/authOptions";
import { getTestsByUser } from "@/lib/testService";
import TestsPage from "./TestsPage";

export const dynamic = "force-dynamic";

export default async function TestsManagementPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const tests = await getTestsByUser(session.user.id);

  return <TestsPage tests={tests} />;
}
