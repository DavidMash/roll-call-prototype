import { useRulesRevision } from './RulesRevisionContext';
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

function RichTokens({ copy, open }: { copy: RichText; open: (reference: Reference, trigger: HTMLElement) => void }) {
  return <>{copy.map((token, index) => token.kind === 'text' ? <span key={index}>{token.value}</span>
    : token.kind === 'term' ? <button key={index} type="button" className="glossary-term" aria-haspopup="dialog"
      aria-label={`Explain ${token.label ?? GLOSSARY[token.id].label}`}
      onClick={event => { event.stopPropagation(); open({ kind: 'term', id: token.id }, event.currentTarget); }}>
      {token.label ?? GLOSSARY[token.id].label}
    </button>
      : <button key={index} type="button" className="glossary-term effect-reference" aria-haspopup="dialog"
        aria-label={`Explain ${token.label ?? effectName(token.effect)}`}
        onClick={event => { event.stopPropagation(); open({ kind: 'effect', effect: token.effect }, event.currentTarget); }}>
        {token.label ?? effectName(token.effect)}
      </button>)}</>;
}

export function RichDescription({ copy, size = 'sm', className, tipOwned = false }: {
  copy: RichText;
  tipOwned?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const revision = useRulesRevision();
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
  const detail = current?.kind === 'term' ? GLOSSARY[current.id].definition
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
        <RichTokens copy={copy} open={open} />
      </Text>
    </Popover.Target>
    {current && <Popover.Dropdown ref={dropdown} className="definition-popup" style={{ maxHeight: 'min(60dvh, 420px)', overflowY: 'auto' }}>
      <Stack gap="xs" role="dialog" data-tip-definition={tipOwned || undefined} aria-label={`${title} definition`}>
        <Group justify="space-between" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            {stack.length > 1 && <ActionIcon variant="subtle" size="sm" aria-label="Back to previous definition"
              onClick={back}><IconArrowLeft size={16} /></ActionIcon>}
            <Text fw={800}>{title}</Text>
          </Group>
          <ActionIcon data-autofocus variant="subtle" size="sm" aria-label="Close definition" onClick={close}><IconX size={16} /></ActionIcon>
        </Group>
        <Text component="div" size="sm"><RichTokens copy={detail} open={open} /></Text>
        {stack.length > 1 && <Button variant="subtle" size="compact-xs" onClick={back}>BACK</Button>}
      </Stack>
    </Popover.Dropdown>}
  </Popover>;
}
