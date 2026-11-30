import type { Metadata } from "next";
import "./globals.css";
import { GlobalLoading } from "@/components/global_loading";

export const metadata: Metadata = { title: "Lant Imports", description: "China-to-Ghana order tracking and sales operations" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><GlobalLoading />{children}</body></html>;
}
