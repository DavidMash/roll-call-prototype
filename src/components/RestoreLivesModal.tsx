import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { lifeRestoreCost } from '../game/config';
import type { Action, Board } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';
import { CurrencySpendButton, currencySpendTarget, useCancelCurrencyPlayback, usePendingSpendPresentation } from './CurrencyTransfers';

const hearts = (lives: number, maximum: number) => Array.from({ length: maximum }, (_, index) => index < lives ? '♥' : '♡').join(' ');

export function RestoreLivesModal({ board: resolvedBoard, opened, busy, onClose, submit }: {
  board: Board; opened: boolean; busy: boolean; onClose: () => void; submit: (action: Action) => void;
}) {
  const pendingSpend = usePendingSpendPresentation();
  const restoring = pendingSpend?.actionType === 'RESTORE_LIFE' ? pendingSpend : null;
  const board = restoring?.before ?? resolvedBoard;
  const cancelCurrencyPlayback = useCancelCurrencyPlayback();
  const close = () => { if (restoring) cancelCurrencyPlayback(); onClose(); };
  const restoresAtThisShop = board.shop?.lifeRestores ?? 0;
  const cost = lifeRestoreCost(restoresAtThisShop);
  const nextCost = lifeRestoreCost(restoresAtThisShop + 1);
  const maximum = board.infernoRewards.upgrades.maxLives;
  const full = board.lives >= maximum;
  return <Modal opened={opened} onClose={close} title="RESTORE HEARTS" centered transitionProps={{ duration: 0 }}>
    <Stack gap="sm">
      <Text size="xl" fw={800} c="red" aria-label={`${board.lives} of ${maximum} Hearts`}>{hearts(board.lives, maximum)}</Text>
      {full ? <Text>All Hearts restored.</Text> : <>
        <Text>Restore 1 Heart.</Text>
      </>}
      <Text size="sm" c="dimmed">Next restore: <CurrencyAmount currency="gold" value={full ? cost : nextCost} /></Text>
      <Text size="sm" c="dimmed">Gold held: <CurrencyAmount currency="gold" value={board.gold} /></Text>
      <Group justify="flex-end"><Button variant="default" onClick={close}>Close</Button>
        <CurrencySpendButton targetId={currencySpendTarget.restoreLife} data-testid="restore-life" color="red"
          disabled={busy || pendingSpend !== null || full || board.gold < cost} onClick={() => submit({ type: 'RESTORE_LIFE' })}>
          {full ? 'ALL HEARTS RESTORED' : <span aria-label={`Restore 1 Heart for ${cost} Gold${board.gold < cost ? ', unavailable' : ''}`}>RESTORE HEART <CurrencyAmount currency="gold" value={cost} accessible={false} /></span>}
        </CurrencySpendButton>
      </Group>
    </Stack>
  </Modal>;
}
