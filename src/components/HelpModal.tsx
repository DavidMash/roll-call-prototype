import { POT_IDS, treasuryRule, TREASURIES, TREASURY_IDS } from '../game/treasuries';
import { kingdomInfo, KINGDOM_IDS } from '../game/kingdoms';
import { useInterestStart, useRulesRevision } from './RulesRevisionContext';
import { Modal, SimpleGrid, Stack, Tabs, Text, Title } from '@mantine/core';
import { CONFIG } from '../game/config';
import { FLAMES, FLAME_IDS } from '../game/flames';
import { HANDS, availableRightHandIds, availableLeftHandIds, handRequirement } from '../game/hands';
import { BOSSES, BOSS_TYPES, MINI_BOSS_TYPES } from '../game/bosses';
import type { Board } from '../game/types';
import { ITEMS, ordinaryItemsForRevision, itemDescription, itemUseInstruction } from '../game/items';
import { SPECIAL_DICE, SPECIAL_DIE_TYPES } from '../game/specialDice';
import { flameVerboseDescription, completeDieEffectDescription } from '../game/effectDescriptions';
import { RarityBadge } from './RarityBadge';
import { DieTypeLabel } from './DieTypeLabel';
import { RichDescription } from './RichDescription';
import { ENGULFMENT_EVIDENCE_ROUNDS, ENGULFMENT_REQUIRED_MULTIPLIER } from '../game/engulfment';



function RuleSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="help-item"><Title order={4}>{title}</Title><Text size="sm" mt={3}>{children}</Text></div>;
}

export function HelpModal({ opened, onClose, board }: { opened: boolean; onClose: () => void; board?: Board }) {
  const revision = useRulesRevision();
  const start = useInterestStart();
  return <Modal opened={opened} onClose={() => { if (!document.querySelector('.definition-popup')) onClose(); }} title="How to Play" size="xl" centered transitionProps={{ duration: 0 }}>
    <Tabs defaultValue="play">
      <Tabs.List grow><Tabs.Tab value="play">How to Play</Tabs.Tab><Tabs.Tab value="scoring">Scoring</Tabs.Tab><Tabs.Tab value="hands">Hands</Tabs.Tab><Tabs.Tab value="dice">Dice</Tabs.Tab><Tabs.Tab value="flames">Flames</Tabs.Tab><Tabs.Tab value="offers">Offers</Tabs.Tab><Tabs.Tab value="bosses">{revision >= 12 ? 'Encounters' : 'Bosses'}</Tabs.Tab><Tabs.Tab value="shop">Camp</Tabs.Tab></Tabs.List>
      <Tabs.Panel value="play" pt="md"><Stack gap="xs">
        <RuleSection title="PLAY HANDS">Select a Hand or Dice, then press PLAY.</RuleSection>
        <RuleSection title="PLAY, FREE PLAY, SCORE">A manual Play normally uses the Hand and rerolls selected Dice. A Free Play scores without spending a Hand use or AP and skips the usual reroll.</RuleSection>
        <RuleSection title="REACH THE ROUND GOAL">Reach the Goal before you run out of playable Hands and Manual Rerolls.</RuleSection>
        <RuleSection title="MANUAL REROLLS">Normally you start with {CONFIG.manualRerollsPerRound} Manual Rerolls. {revision >= 24 ? 'Trials and upgrades' : 'Trials, Treasuries and upgrades'} can change this. Normally spend 1 per Die. Flywheel covers its own Die. A battle reroll still costs 1 AP.</RuleSection>
        <RuleSection title="HEARTS">An ordinary Bust costs 1 Heart. Retry at Camp if you have Hearts left. Losing your final Heart normally ends the run.</RuleSection>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="offers" pt="md"><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{ordinaryItemsForRevision(revision).map(id => <div key={id} className="help-item">
        <Text size="sm" fw={700}>{ITEMS[id].name} <RarityBadge rarity={ITEMS[id].rarity} compact /></Text><Text size="xs">{board ? itemDescription(id, board) : ITEMS[id].description} {itemUseInstruction(id, revision)}.</Text>
      </div>)}</SimpleGrid></Tabs.Panel>
      <Tabs.Panel value="scoring" pt="md"><Stack gap="xs">
        <Title order={3}>PIPS × MULT × XMULT = Score</Title>
        {revision >= 32 && <Text size="sm">Clearing a Round earns 10G. Interest pays 1G at {start}G held and another 1G each time your savings double, up to {revision >= 33 ? '10G' : 'your limit'}. {revision >= 33 && 'Tax Evasion doubles Interest and its limit. '} Each full 20% above the Goal earns 1 Temper. The limit starts at 10 Temper.</Text>}
        <Text size="sm">Dice contribute PIPS. Training raises the Hand’s MULT.</Text>
        <Text size="sm">Flames and other effects can add XMULT.</Text>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="hands" pt="md"><Stack gap="md">
        <div><Title order={4}>LEFT HANDS</Title><Text size="sm">Rank Hands score matching Dice. Chance includes all active Dice.</Text>
          <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs" mt="xs">{availableLeftHandIds(board??{}).map(hand => <div key={hand} className="help-item"><Text size="sm" fw={700}>{HANDS[hand].name}</Text>{<Text size="xs" c="dimmed">{handRequirement(hand)}</Text>}</div>)}</SimpleGrid></div>
        <div><Title order={4}>RIGHT HANDS</Title><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" mt="xs">{availableRightHandIds(board??{}).map(hand => <div key={hand} className="help-item">
          <Text size="sm" fw={700}>{HANDS[hand].name}</Text><Text size="xs" c="dimmed">{handRequirement(hand)}</Text>
        </div>)}</SimpleGrid></div>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="dice" pt="md"><Stack gap="sm"><Text size="sm">Your Roster rolls each Round. Dice in Storage stay inactive. Rewards can expand your Roster.</Text><Text size="sm">With Temper and two special Dice, open the Forge. Matching effects combine their levels. Different effects stay together. Normal Dice can then contribute Basic levels.</Text><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{SPECIAL_DIE_TYPES.map(id => <div key={id} className="help-item" data-testid={`help-die-${id}`}>
        <Text size="sm" fw={700}><DieTypeLabel type={id} /> <RarityBadge rarity={SPECIAL_DICE[id].rarity!} compact /></Text><RichDescription copy={completeDieEffectDescription([{ type: id, level: 1 }], revision)} size="xs" />
      </div>)}</SimpleGrid></Stack></Tabs.Panel>
      <Tabs.Panel value="flames" pt="md"><Stack gap="sm">
        <Text size="sm">Keep up to 5 Flames. Invest Gold in an Ember under Flames at Camp. At 100 Gold it becomes a Bonfire.</Text>
        <Text size="sm"><strong>Charge:</strong> Charge starts at ×1. Charge Flames multiply it in trigger order up to their shared Max Charge. Multiple developed Charge Flames also raise Max Charge through pair synergy. Arm the stored factor for your next manual Play.</Text>
        {board?.infernoProgress.evaluationIndex ? <Text size="sm"><strong>Inferno Deal:</strong> {revision >= 32 ? 'The Inferno considers your five strongest Rounds this Chapter. A valuable Die may help you qualify or improve the Deal.' : <>After at least three clears, the Inferno evaluates realized Flame power across {revision >= 15 ? 'this Chapter’s qualifying clears' : 'up to your latest ' + ENGULFMENT_EVIDENCE_ROUNDS + ' clears'}. Once impressed at ×{ENGULFMENT_REQUIRED_MULTIPLIER}, it names the smallest Flame bundle that supports its best offer and may also request an important die.</>} Declining keeps your build and ends this offer.</Text> : null}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{FLAME_IDS.map(id => <div key={id} className="help-item" data-testid={`help-flame-${id}`}>
          <Text size="sm" fw={700}>🔥 {FLAMES[id].name} <RarityBadge rarity={FLAMES[id].rarity} compact /></Text><RichDescription copy={flameVerboseDescription(id, revision)} size="xs" />
        </div>)}</SimpleGrid>
      </Stack></Tabs.Panel>
      <Tabs.Panel value="bosses" pt="md"><Stack gap="md">
        <div><Title order={4}>{revision >= 13 ? 'TREASURIES' : 'MINI-BOSSES'}</Title><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" mt="xs"> {revision >= 13 ? (revision >= 24 ? POT_IDS : TREASURY_IDS).map(id => <div key={id} className="help-item">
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
        <Text size="sm">Switch tabs without losing offers or purchases. Flames appears after you acquire a Flame.</Text>
        <Text size="sm">Training raises a Hand’s MULT. It costs more as the Hand pulls ahead of others on its side.</Text>
      </Stack></Tabs.Panel>
    </Tabs>
  </Modal>;
}
