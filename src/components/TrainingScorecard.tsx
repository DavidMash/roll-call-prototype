import {handRequirement} from '../game/hands';
import { Button, Group, Popover, Text } from '@mantine/core';
import { availableRightHandIds, availableLeftHandIds, handStats, HANDS, relativeHandStrengthTiers } from '../game/hands';
import { createTrainingSession, quoteTraining } from '../game/training';
import type { HandId, HandLevels, Shop } from '../game/types';
import { formatPlayerNumber, formatOpponentStat } from '../game/copy';
import { CurrencyAmount } from './CurrencyAmount';

const COMPACT_HAND_NAMES: Partial<Record<HandId, string>> = {
  threeKind: '3 of a Kind', smallStraight: 'Sm Straight', fourKind: '4 of a Kind',
  largeStraight: 'Lg Straight', fiveKind: '5 of a Kind',
};

function TrainingSection({ title, hands, levels, shop, gold, busy, onTrain }: {
  title: 'Left' | 'Right'; hands: HandId[]; levels: HandLevels; shop: Shop; gold: number; busy: boolean;
  onTrain: (hand: HandId) => void;
}) {
  const session = shop.trainingSession ?? createTrainingSession(levels);
  const baseline = title === 'Left' ? session.leftBaseline : session.rightBaseline;
  const strengthTiers = relativeHandStrengthTiers(levels, hands);
  return <section className="scorecard-section training-scorecard-section" aria-labelledby={`training-${title.toLowerCase()}`}>
    <Group justify="space-between" gap="xs" className="training-section-heading">
      <Text id={`training-${title.toLowerCase()}`} className="scorecard-section-title" size="xs" fw={700} tt="uppercase">{title}</Text>
      <Text size="xs" c="dimmed">Baseline · Lv. {formatPlayerNumber(baseline)}</Text>
    </Group>
    <div className="scorecard-rows">
      {hands.map(hand => {
        const stats = handStats(hand, levels[hand]);
        const nextStats = handStats(hand, levels[hand] + 1);
        const quote = quoteTraining(session, levels, hand);
        const unaffordable = quote.actualPrice === null || gold < quote.actualPrice;
        const strength = strengthTiers[hand] ?? 'normal';
        const priceLabel = quote.actualPrice === null ? 'unavailable'
          : quote.waivedByOnTheHouse ? `free, ${formatPlayerNumber(quote.normalPrice!)} Gold value`
          : `${formatPlayerNumber(quote.actualPrice)} Gold`;
        const compactPrice = quote.actualPrice === null ? 'TRAIN —' : quote.waivedByOnTheHouse
          ? 'TRAIN FREE' : <span className="button-currency-label" style={{flexWrap:'wrap',justifyContent:'center',lineHeight:1.15}}>
            {unaffordable?'LOW GOLD':'TRAIN'} {quote.actualPrice>=1_000_000
              ? <span>≈{formatOpponentStat(quote.actualPrice)}G</span>
              : <CurrencyAmount currency="gold" value={quote.actualPrice} accessible={false} />}
          </span>;
        return <div key={hand} className="training-scorecard-row" data-testid={`training-offer-${hand}`}
          data-tutorial={`training-${hand}`} data-strength-tier={strength}>
          <Popover width={240} position="bottom" withArrow>
          <Popover.Target><button type="button" className={`training-hand-summary strength-${strength}`}
            aria-label={'Inspect '+HANDS[hand].name+' Training'}>
            <span className="scorecard-hand-name" title={handRequirement(hand)}><span className="hand-name-full">{HANDS[hand].name}</span>
              <span className="hand-name-compact">{COMPACT_HAND_NAMES[hand] ?? HANDS[hand].name}</span>
              <span className="hand-level" data-testid={`training-stats-${hand}`}>
                <span className="hand-level-value">Lv. {formatPlayerNumber(stats.level)}</span>
                <span className="hand-stat hand-mult-stat"><strong key={stats.level}>×{formatOpponentStat(stats.handMultiplier)}</strong><small>MULT</small></span>
              </span></span>
            <span aria-hidden="true">ⓘ</span>
          </button></Popover.Target>
          <Popover.Dropdown>
            <strong>{HANDS[hand].name}</strong>
            <Text size="sm">{handRequirement(hand)}</Text>
            <Text size="sm">Current ×{formatPlayerNumber(stats.handMultiplier)} MULT</Text>
            <Text size="sm">Next level ×{formatPlayerNumber(nextStats.handMultiplier)} MULT</Text>
            {quote.actualPrice!==null && quote.actualPrice>=1_000_000 && <Text size="sm">Cost · {priceLabel}</Text>}
            {unaffordable && <Text size="sm">{quote.actualPrice===null?'Training unavailable':'Need '+formatPlayerNumber(quote.actualPrice-gold)+' more Gold'}</Text>}
          </Popover.Dropdown></Popover>
          <Button className="training-action" size="compact-xs" color="violet" variant="light"
            disabled={busy || unaffordable} onClick={() => onTrain(hand)} data-testid={`train-${hand}`}
            aria-label={`Train ${HANDS[hand].name} for ${priceLabel}`}>
            {compactPrice}
          </Button>
        </div>;
      })}
    </div>
  </section>;
}

export function TrainingScorecard({ handLevels, unlockedHands, shop, gold, busy, onTrain }: {
  handLevels: HandLevels; unlockedHands: readonly HandId[]; shop: Shop; gold: number; busy: boolean; onTrain: (hand: HandId) => void;
}) {
  return <div className="scorecard training-scorecard" data-testid="training-scorecard">
    <div className="scorecard-grid">
      <TrainingSection title="Left" hands={availableLeftHandIds({ unlockedHands })} levels={handLevels} {...{ shop, gold, busy, onTrain }} />
      <TrainingSection title="Right" hands={availableRightHandIds({ unlockedHands })} levels={handLevels} {...{ shop, gold, busy, onTrain }} />
    </div>
  </div>;
}
