import { authOptions } from "@/app/api/auth/authOptions";
import { getServerSession } from "next-auth/next";
import { redirect, RedirectType } from "next/navigation";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession(authOptions);

  console.log(session);

  if (!session) {
    redirect("/login", RedirectType.replace);
  }

  return <>{children}</>;
}
