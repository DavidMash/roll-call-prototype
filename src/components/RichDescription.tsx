import { useInterestStart, useRulesRevision } from './RulesRevisionContext';
import { ActionIcon, Button, Group, Popover, Stack, Text } from '@mantine/core';
import { IconArrowLeft, IconX } from '@tabler/icons-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { EffectReference, GlossaryTermId, RichText } from '../game/richText';
import { GLOSSARY } from '../game/glossary';
import { flameVerboseDescription, specialDieVerboseDescription, specialOfferVerboseDescription } from '../game/effectDescriptions';
import { SPECIAL_DICE } from '../game/specialDice';
import { FLAMES } from '../game/flames';
import { SPECIAL_OFFERS } from '../game/specialOffers';

type Reference = { kind: 'term'; id: GlossaryTermId } | { kind: 'effect'; effect: EffectReference };

const effectName = (reference: EffectReference): string => reference.kind === 'die' ? SPECIAL_DICE[reference.id].name
  : reference.kind === 'flame' ? FLAMES[reference.id].name : SPECIAL_OFFERS[reference.id].name;
const effectCopy = (reference: EffectReference, revision: ReturnType<typeof useRulesRevision>): RichText => reference.kind === 'die'
  ? specialDieVerboseDescription(reference.id, 1, revision)
  : reference.kind === 'flame' ? flameVerboseDescription(reference.id, revision) : specialOfferVerboseDescription(reference.id, undefined, revision);

function RichTokens({ copy, open, definitionOpen }: { copy: RichText; definitionOpen: boolean; open: (reference: Reference, trigger: HTMLElement) => void }) {
  const seen = new Set<string>();
  return <>{copy.map((token, index) => {
    if (token.kind === 'text') return <span key={index}>{token.value}</span>;
    const id = token.kind === 'term' ? token.id : token.effect.kind + '/' + token.effect.id;
    const label = token.label ?? (token.kind === 'term' ? GLOSSARY[token.id].label : effectName(token.effect));
    if (seen.has(id)) return <span key={index}>{label}</span>;
    seen.add(id);
    return <button key={index} type="button" className={token.kind === 'term' ? 'glossary-term' : 'glossary-term effect-reference'}
      data-mantine-stop-propagation={definitionOpen || undefined} aria-haspopup="dialog" aria-label={'Explain ' + label}
      onPointerDown={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()}
      onClick={event => { event.stopPropagation(); open(token, event.currentTarget); }}>{label}</button>;
  })}</>;
}

export function RichDescription({ copy, size = 'sm', className, tipOwned = false }: {
  copy: RichText;
  tipOwned?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const revision = useRulesRevision();
  const start = useInterestStart();
  const [stack, setStack] = useState<Reference[]>([]);
  const opener = useRef<HTMLElement | null>(null);
  const dropdown = useRef<HTMLDivElement>(null);
  const nestedTriggers = useRef<string[]>([]);
  const returnLabel = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!returnLabel.current) return;
    const buttons = dropdown.current?.querySelectorAll<HTMLButtonElement>('button.glossary-term');
    Array.from(buttons ?? []).find(button => button.getAttribute('aria-label') === returnLabel.current)?.focus();
    returnLabel.current = null;
  }, [stack]);
  const current = stack.at(-1);
  const title = current?.kind === 'term' ? GLOSSARY[current.id].label
    : current?.kind === 'effect' ? effectName(current.effect) : '';
  const detail = current?.kind === 'term' ? revision >= 32 && current.id === 'interest'
    ? [{kind: 'text' as const, value: `Earn 1G for holding ${start}G. Each additional Gold of Interest requires twice the savings. ${revision >= 33 ? 'The limit is 10G.' : 'The limit starts at 10G.'} Tax Evasion doubles Interest and its limit.`}]
    : GLOSSARY[current.id].definition
    : current?.kind === 'effect' ? effectCopy(current.effect, revision) : [];
  const open = (reference: Reference, trigger: HTMLElement) => {
    if (!stack.length) opener.current = trigger;
    else nestedTriggers.current.push(trigger.getAttribute('aria-label') ?? '');
    setStack(previous => [...previous, reference]);
  };
  const back = () => {
    returnLabel.current = nestedTriggers.current.pop() ?? null;
    setStack(previous => previous.slice(0, -1));
  };
  const close = useCallback(() => {
    nestedTriggers.current = [];
    setStack([]);
    opener.current?.focus({ preventScroll: true });
  }, []);
  const opened = !!current;
  useEffect(() => {
    if (!opened) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [opened, close]);
  return <Popover opened={stack.length > 0} onChange={opened => { if (!opened) close(); }}
    position="bottom-start" width="min(340px, calc(100vw - 16px))" shadow="xl" zIndex={410} trapFocus withinPortal withRoles={false}
    withOverlay overlayProps={{ backgroundOpacity: 0, onClick: close }} transitionProps={{ duration: 0 }} clickOutsideEvents={['click']}>
    <Popover.Target>
      <Text component="span" size={size} className={`rich-description ${className ?? ''}`}>
        <RichTokens copy={copy} open={open} definitionOpen={opened} />
      </Text>
    </Popover.Target>
    {current && <Popover.Dropdown ref={dropdown} className="definition-popup" style={{ maxHeight: 'min(60dvh, 420px)', overflowY: 'auto' }}>
      <Stack gap="xs" role="dialog" data-tip-definition={tipOwned || undefined} aria-label={`${title} definition`}>
        <Group justify="space-between" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            {stack.length > 1 && <ActionIcon data-mantine-stop-propagation="true" variant="subtle" size="sm" aria-label="Back to previous definition"
              onClick={back}><IconArrowLeft size={16} /></ActionIcon>}
            <Text fw={800}>{title}</Text>
          </Group>
          <ActionIcon data-mantine-stop-propagation="true" data-autofocus variant="subtle" size="sm" aria-label="Close definition" onClick={close}><IconX size={16} /></ActionIcon>
        </Group>
        <Text component="div" size="sm"><RichTokens copy={detail} open={open} definitionOpen /></Text>
        {stack.length > 1 && <Button data-mantine-stop-propagation="true" variant="subtle" size="compact-xs" onClick={back}>BACK</Button>}
      </Stack>
    </Popover.Dropdown>}
  </Popover>;
}
