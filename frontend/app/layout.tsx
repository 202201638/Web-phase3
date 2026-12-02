import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import { Providers } from "@/app/providers";
import { NotificationContainer } from "@/components/ui/NotificationToast";

export const metadata: Metadata = {
  title: "ClipSphere",
  description: "Share your moments with the world",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-gray-50">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <NotificationContainer />
        </Providers>
      </body>
    </html>
  );
}
