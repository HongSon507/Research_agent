import type { Metadata } from "next";
import "./globals.css";
import { RexcelProvider } from "@/context/RexcelContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Rexcel – Nền tảng Quản lý & Kết nối Nghiên cứu Khoa học",
  description:
    "Nền tảng quản lý vòng đời đề tài & grant nghiên cứu, công khai hồ sơ giảng viên – matching nhóm, và Research Portfolio Intelligence Agent.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <RexcelProvider>
          <AppShell>{children}</AppShell>
        </RexcelProvider>
      </body>
    </html>
  );
}
