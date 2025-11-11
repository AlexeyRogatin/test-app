import type { Metadata } from "next";
import "./globals.css";
import AuthSessionProvider from "@/providers/SessionProvider";

export const metadata: Metadata = {
  title: "Confidence Test App",
  description:
    "This is an app for creating simple tests to share with other perople and get stats",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
