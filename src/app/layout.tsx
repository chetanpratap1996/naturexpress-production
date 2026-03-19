import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/AppContext";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "NatureXpress - EUDR Compliance Platform",
  description: "Simplify EUDR compliance for exporters worldwide",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AppProvider>
          <Navbar />
          {/* Offset content for desktop sidebar (w-56) and mobile top bar (h-14) */}
          <div className="lg:pl-56 pt-14 lg:pt-0">
            {children}
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
