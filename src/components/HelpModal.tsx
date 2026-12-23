import { treasuryRule, TREASURIES, TREASURY_IDS } from '../game/treasuries';
import { kingdomInfo, KINGDOM_IDS } from '../game/kingdoms';
import { useRulesRevision } from './RulesRevisionContext';
import { Modal, SimpleGrid, Stack, Tabs, Text, Title } from '@mantine/core';
import { CONFIG } from '../game/config';
import { FLAMES, FLAME_IDS } from '../game/flames';
import { HANDS, RIGHT_HAND_IDS, LEFT_HAND_IDS } from '../game/hands';
import { BOSSES, BOSS_TYPES, MINI_BOSS_TYPES } from '../game/bosses';
import type { Board, HandId } from '../game/types';
import { ITEMS, ordinaryItemsForRevision, itemDescription, itemUseInstruction } from '../game/items';
import { SPECIAL_DICE, SPECIAL_DIE_TYPES } from '../game/specialDice';
import { flameVerboseDescription, completeDieEffectDescription } from '../game/effectDescriptions';
import { RarityBadge } from './RarityBadge';
import { DieTypeLabel } from './DieTypeLabel';
import { RichDescription } from './RichDescription';
import { ENGULFMENT_EVIDENCE_ROUNDS, ENGULFMENT_REQUIRED_MULTIPLIER } from '../game/engulfment';

const RIGHT_HAND_RULES: Partial<Record<HandId, string>> = {
  pair: 'Two matching Faces.',
  twoPair: 'Two different pairs.',
  threeKind: 'Three matching Faces.',
  smallStraight: 'Four consecutive Faces.',
  fullHouse: 'Three of one Face and two of another.',
  fourKind: 'Four matching Faces.',
  largeStraight: 'Five consecutive Faces.',
  fiveKind: 'Five matching Faces.',
};
const LEFT_HAND_RULES: Partial<Record<HandId, string>> = {
  chance: 'Scores every active Roster die.',
};

function RuleSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="help-item"><Title order={4}>{title}</Title><Text size="sm" mt={3}>{children}</Text></div>;
}

export function HelpModal({ opened, onClose, board }: { opened: boolean; onClose: () => void; board?: Board }) {
  const revision = useRulesRevision();
  return <Modal opened={opened} onClose={() => { if (!document.querySelector('.definition-popup')) onClose(); }} title="How to Play" size="xl" centered transitionProps={{ duration: 0 }}>
    <Tabs defaultValue="play">
      <Tabs.List grow><Tabs.Tab value="play">How to Play</Tabs.Tab><Tabs.Tab value="scoring">Scoring</Tabs.Tab><Tabs.Tab value="hands">Hands</Tabs.Tab><Tabs.Tab value="dice">Dice</Tabs.Tab><Tabs.Tab value="flames">Flames</Tabs.Tab><Tabs.Tab value="offers">Offers</Tabs.Tab><Tabs.Tab value="bosses">{revision >= 12 ? 'Encounters' : 'Bosses'}</Tabs.Tab><Tabs.Tab value="shop">Camp</Tabs.Tab></Tabs.List>
      <Tabs.Panel value="play" pt="md"><Stack gap="xs">
        <RuleSection title="PLAY HANDS">Choose a hand, select the dice that score, and Play.</RuleSection>
        <RuleSection title="PLAY, FREE PLAY, SCORE">A Play commits a hand and rerolls its selected dice afterward. A Free Play does neither. Each die contribution is a Score and may activate its effect.</RuleSection>
        <RuleSection title="CLEAR THE ROUND TARGET">Reach the Round Target before you run out of playable Hands and Manual Rerolls.</RuleSection>
        <RuleSection title="MANUAL REROLLS">Normally you start with {CONFIG.manualRerollsPerRound} Manual Rerolls. Trials, Treasuries and upgrades can change this. Each selected die normally costs one. An available Flywheel use automatically covers only that die's cost.</RuleSection>
        <RuleSection title="LIVES">Busting costs a Life and sends you back to Camp. Fail without any of your {CONFIG.maxLives} Lives remaining and the run ends.</RuleSection>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="offers" pt="md"><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{ordinaryItemsForRevision(revision).map(id => <div key={id} className="help-item">
        <Text size="sm" fw={700}>{ITEMS[id].name} <RarityBadge rarity={ITEMS[id].rarity} compact /></Text><Text size="xs">{itemUseInstruction(id, revision)}. {board ? itemDescription(id, board) : ITEMS[id].description}</Text>
      </div>)}</SimpleGrid></Tabs.Panel>
      <Tabs.Panel value="scoring" pt="md"><Stack gap="xs">
        <Title order={3}>Pips × Mult × XMult = Score</Title>
        <Text size="sm">Dice contribute Pips. The Hand applies Mult. Your build can add XMult.</Text>
        <Text size="sm">Mult comes from the hand.</Text>
        <Text size="sm">XMult comes from effects such as Flames.</Text>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="hands" pt="md"><Stack gap="md">
        <div><Title order={4}>LEFT HANDS</Title><Text size="sm">Number hands score any number of matching Faces. Chance scores the whole active Roster.</Text>
          <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs" mt="xs">{LEFT_HAND_IDS.map(hand => <div key={hand} className="help-item"><Text size="sm" fw={700}>{HANDS[hand].name}</Text>{LEFT_HAND_RULES[hand] && <Text size="xs" c="dimmed">{LEFT_HAND_RULES[hand]}</Text>}</div>)}</SimpleGrid></div>
        <div><Title order={4}>RIGHT HANDS</Title><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" mt="xs">{RIGHT_HAND_IDS.map(hand => <div key={hand} className="help-item">
          <Text size="sm" fw={700}>{HANDS[hand].name}</Text><Text size="xs" c="dimmed">{RIGHT_HAND_RULES[hand]}</Text>
        </div>)}</SimpleGrid></div>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="dice" pt="md"><Stack gap="sm"><Text size="sm">Your collection begins with five Roster slots and five Storage slots. Rewards can expand the active Roster to six or seven; Storage dice stay out of the Round. Each special effect has a unique rule plus a consistent color and icon identity.</Text><Text size="sm">The Forge appears once you have Temper and at least two special dice. Choose two unordered dice to combine: shared effects gain levels, while different effects are carried into the forged result. After the Forge is revealed, Normal dice can contribute Basic levels.</Text><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{SPECIAL_DIE_TYPES.map(id => <div key={id} className="help-item" data-testid={`help-die-${id}`}>
        <Text size="sm" fw={700}><DieTypeLabel type={id} /> <RarityBadge rarity={SPECIAL_DICE[id].rarity!} compact /></Text><RichDescription copy={completeDieEffectDescription([{ type: id, level: 1 }], revision)} size="xs" />
      </div>)}</SimpleGrid></Stack></Tabs.Panel>
      <Tabs.Panel value="flames" pt="md"><Stack gap="sm">
        <Text size="sm">You can keep up to five Flames. Feed Gold to an Ember in Fire Keeping to strengthen it; at 100 Gold, it becomes a Bonfire.</Text>
        <Text size="sm"><strong>Charge:</strong> Charge starts at ×1. Charge Flames multiply it in trigger order up to their shared Max Charge. Multiple developed Charge Flames also raise Max Charge through pair synergy. Arm the stored factor for your next manual Play.</Text>
        {board?.infernoProgress.evaluationIndex ? <Text size="sm"><strong>Inferno Deal:</strong> After at least three clears, the Inferno evaluates realized Flame power across {revision >= 15 ? 'this Chapter’s qualifying clears' : 'up to your latest ' + ENGULFMENT_EVIDENCE_ROUNDS + ' clears'}. Once impressed at ×{ENGULFMENT_REQUIRED_MULTIPLIER}, it names the smallest Flame bundle that supports its best offer and may also request an important die. Declining keeps your build and ends this offer.</Text> : null}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{FLAME_IDS.map(id => <div key={id} className="help-item" data-testid={`help-flame-${id}`}>
          <Text size="sm" fw={700}>🔥 {FLAMES[id].name} <RarityBadge rarity={FLAMES[id].rarity} compact /></Text><RichDescription copy={flameVerboseDescription(id, revision)} size="xs" />
        </div>)}</SimpleGrid>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="bosses" pt="md"><Stack gap="md">
        <div><Title order={4}>{revision >= 13 ? 'TREASURIES' : 'MINI-BOSSES'}</Title><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" mt="xs"> {revision >= 13 ? TREASURY_IDS.map(id => <div key={id} className="help-item">
          <Text size="sm" fw={700}>{TREASURIES[id].name}</Text><Text size="xs" c="dimmed">{treasuryRule(id,revision)}</Text>
        </div>) : MINI_BOSS_TYPES.filter(id => revision < 12 || id !== 'pendulum').map(id => <div key={id} className="help-item">
          <Text size="sm" fw={700}>{BOSSES[id].name}</Text><Text size="xs" c="dimmed">{BOSSES[id].shortRule}</Text>
        </div>)}</SimpleGrid></div>
        <div><Title order={4}>{revision >= 12 ? 'FINAL TRIALS' : 'BOSSES'}</Title><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" mt="xs">{revision >= 12 ? KINGDOM_IDS.map(id => <div key={id} className="help-item">
          <Text size="sm" fw={700}>{kingdomInfo(id,revision).trialName}</Text><Text size="xs" c="dimmed">{kingdomInfo(id,revision).rule}</Text>
        </div>) : BOSS_TYPES.map(id => <div key={id} className="help-item">
          <Text size="sm" fw={700}>{BOSSES[id].name}</Text><Text size="xs" c="dimmed">{BOSSES[id].shortRule}</Text>
        </div>)}</SimpleGrid></div>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="shop" pt="md"><Stack gap="xs"><Text size="sm" fw={700}>DICE | TRAINING | FIRE KEEPING</Text>
        <Text size="sm">Use the Camp tabs to move freely between sections without losing offers, purchases, Gold, Training prices, or Flame state. Fire Keeping appears after you acquire a Flame.</Text>
        <Text size="sm">Training lets you improve any hand. A hand becomes more expensive as it rises above the rest of its Left or Right section; catching up right hands stays inexpensive.</Text>
      </Stack></Tabs.Panel>
    </Tabs>
  </Modal>;
}
