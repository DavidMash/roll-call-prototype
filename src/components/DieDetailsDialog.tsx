import { Modal, ScrollArea, Stack } from '@mantine/core';
import type { ReactNode } from 'react';

export function DieDetailsDialog({ title, children, onClose }: { title: ReactNode; children: ReactNode; onClose: () => void }) {
  return <Modal opened onClose={onClose} title={title} size="lg" centered transitionProps={{ duration: 0 }}
    data-testid="die-details-modal" scrollAreaComponent={ScrollArea.Autosize}>
    <Stack gap="sm">{children}</Stack>
  </Modal>;
}
