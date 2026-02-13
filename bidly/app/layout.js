import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "Bidly | Upwork Intelligence",
  description: "Personal Bloomberg Terminal for Upwork",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-[#0F0F0F] text-gray-200 antialiased min-h-screen flex flex-col">
        <nav className="border-b border-gray-800 bg-[#1A1A1A] sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-emerald-500 font-black text-xl font-mono tracking-tighter">
                BIDLY
              </span>
              <span className="text-gray-600 text-sm font-medium uppercase tracking-widest ml-2">
                Terminal
              </span>
            </div>
            <div className="flex gap-6 text-sm font-medium">
              <Link
                href="/"
                className="hover:text-emerald-400 transition-colors"
              >
                Overview
              </Link>
              <Link
                href="/analytics"
                className="hover:text-emerald-400 transition-colors"
              >
                Analytics & Insights
              </Link>
            </div>
          </div>
        </nav>
        <div className="flex-grow font-mono">{children}</div>
      </body>
    </html>
  );
}
