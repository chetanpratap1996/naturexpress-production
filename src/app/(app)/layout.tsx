import { AppProvider } from '@/lib/AppContext';
import Navbar from '@/components/Navbar';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProvider>
      <div style={{ display: 'flex', width: '100%', height: '100vh', overflow: 'hidden' }}>
        <Navbar />
        <main className="nx-main-content">
          {children}
        </main>
      </div>
      <style>{`
        .nx-main-content {
          flex: 1;
          height: 100vh;
          overflow-y: auto;
          margin-left: 220px;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        @media (max-width: 1023px) {
          .nx-main-content { 
            margin-left: 0 !important; 
            padding-top: 56px !important; 
          }
        }
      `}</style>
    </AppProvider>
  );
}
