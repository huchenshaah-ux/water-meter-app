import type { Metadata } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "Water Meter Reader",
  description: "Capture and track water meter readings with AI",
  manifest: "/manifest.json",
  themeColor: "#1D9E75",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50">
        <div className="max-w-md mx-auto relative min-h-screen pb-20">
          {children}
        </div>
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <div className="max-w-md mx-auto">
            <BottomNav />
          </div>
        </div>
      </body>
    </html>
  );
}
