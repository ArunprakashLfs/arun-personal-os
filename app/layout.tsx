import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Personal OS", description: "Finance and career management dashboard for everyone" };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
