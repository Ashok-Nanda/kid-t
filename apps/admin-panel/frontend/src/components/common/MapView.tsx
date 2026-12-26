'use client';

import React from 'react';
import type { ClientMapConfig, JourneyRecord } from '@/lib/api-client';
import { LiveMapCanvas, type LiveTelemetryTarget } from '@/components/LiveMapCanvas';
import { SectionCard } from './Card';

export function MapView({
  title = 'Live GPS Map',
  subtitle,
  actions,
  selectedJourney,
  telemetryOverride,
  mapConfig,
  activeRidesCount,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  selectedJourney: JourneyRecord | null;
  telemetryOverride?: LiveTelemetryTarget | null;
  mapConfig?: ClientMapConfig | null;
  activeRidesCount: number;
}) {
  return (
    <SectionCard title={title} subtitle={subtitle} actions={actions}>
      <LiveMapCanvas
        selectedJourney={selectedJourney}
        telemetryOverride={telemetryOverride}
        mapConfig={mapConfig}
        activeRidesCount={activeRidesCount}
      />
    </SectionCard>
  );
}
