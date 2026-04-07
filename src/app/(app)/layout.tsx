import { AppProvider } from '@/lib/AppContext';
import Navbar from '@/components/Navbar';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProvider>
      <Navbar />
      <style>{`
        /* Sidebar layout offsets — only for authenticated app pages */
        #main-content {
          padding-left: 0;
          padding-top: 56px;    /* mobile: navbar height */
        }
        @media (min-width: 1024px) {
          #main-content {
            padding-left: 220px; /* desktop: sidebar width */
            padding-top: 0;
          }
        }
      `}</style>
      {children}
    </AppProvider>
  );
}
