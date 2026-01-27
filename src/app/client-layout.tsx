'use client';

import Navbar from '@/components/Navbar';
import { AuthProvider } from '@/contexts/AuthContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Navbar />
        {children}
      </AuthProvider>
    </ErrorBoundary>
  );
}
