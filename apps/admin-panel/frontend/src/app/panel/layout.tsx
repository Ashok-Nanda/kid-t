import React from 'react';
import { PanelProvider } from '@/features/panel/context/PanelContext';
import { PanelShell } from '@/features/panel/layout/PanelShell';

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PanelProvider>
      <PanelShell>{children}</PanelShell>
    </PanelProvider>
  );
}
