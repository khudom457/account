import type { Metadata } from "next";
import { LocaleProvider } from "@/components/locale-provider";
import "./globals.css";
import "./language.css";

export const metadata: Metadata = {
  title: "SOAHOEM Store | ហាងទំនិញឌីជីថល",
  description: "ហាងទំនិញឌីជីថល ជាមួយគណនីអតិថិជន ការបញ្ជាទិញ និងប្រព័ន្ធគ្រប់គ្រងហាង។",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="km">
      <body className="antialiased"><LocaleProvider>{children}</LocaleProvider></body>
    </html>
  );
}
