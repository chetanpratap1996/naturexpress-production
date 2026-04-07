import { AppProvider } from '@/lib/AppContext';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppProvider>{children}</AppProvider>;
}
