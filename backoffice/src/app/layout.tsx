import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyShop Backoffice",
  description: "Staff backoffice for MyShop",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
