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
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased" style={{ margin: 0, padding: 0, background: '#f0f9f9' }}>
        <AppProvider>
          <Navbar />
          {/*
            Desktop: padding-left 220px (sidebar width) + padding-top 0
            Mobile:  padding-left 0 + padding-top 56px (top bar height)
            Done via inline styles + a style tag since we can't rely on
            arbitrary Tailwind classes being purged correctly.
          */}
          <div id="main-content" style={{ minHeight: '100vh' }}>
            {children}
          </div>
          <style>{`
            #main-content {
              padding-left: 0;
              padding-top: 56px;
            }
            @media (min-width: 1024px) {
              #main-content {
                padding-left: 220px;
                padding-top: 0;
              }
            }
          `}</style>
        </AppProvider>
      </body>
    </html>
  );
}
