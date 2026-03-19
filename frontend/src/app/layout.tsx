import type { Metadata } from "next";
import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "BizDoctor AI",
  description: "AI business diagnosis and action planning for solo founders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-frame">
          <header className="topbar">
            <div className="topbar-inner">
              <div className="wordmark">
                <Link className="wordmark-mark" href="/">
                  <span className="wordmark-biz">BizDoctor</span>{" "}
                  <span className="wordmark-ai">AI</span>
                </Link>
                <span className="wordmark-sub">AI Business Consulting</span>
              </div>
              <AuthNav />
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
