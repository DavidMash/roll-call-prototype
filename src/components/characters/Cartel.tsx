import { Button, Group, FocusTrap, Stack } from '@mantine/core';
import { createCollectibleDie } from '../../game/dice';
import { CollectibleDieVisual } from '../CollectibleDieVisual';
import { CollectibleDetails } from '../FaceDetailsModal';
import { DieEffectsLabel } from '../DieTypeLabel';
import { useState } from 'react';
import { cartelQuote, manifest, policy } from '../../game/cartel';
import { risk, seized } from '../../game/patrol';
import { currentQuest, questCommand, type Quest, type QuestAction } from '../../game/quests';
import { SPECIAL_DICE, contrabandTypes } from '../../game/specialDice';
import type { GameState, Action } from '../../game/types';
import { CharacterStage } from './CharacterStage';
import './questEncounter.css';

export function ContrabandShipment({state,q}:{state:GameState;q:Quest}) {
  const shipment = q.cartel!.shipment;
  const [inspected,inspect] = useState<ReturnType<typeof createCollectibleDie>>();
  return <>
    {Array.from(new Set(shipment)).map((type,i) => {
      const sample = createCollectibleDie(-1-i,type,1);
      return <button className="collector-sample" key={type} onClick={() => inspect(sample)}>
        <CollectibleDieVisual die={sample} animated presentationId={'shipment-'+type}/>
        {shipment.filter(t=>t===type).length} × {SPECIAL_DICE[type].name}
      </button>;
    })}
    {inspected && <CollectibleDetails board={state} die={inspected} displayedFace={inspected.value}
      animatedDice liveRuntime={false} onClose={() => inspect(undefined)}/>}
  </>;
}

function label(d: ReturnType<typeof manifest>[number], includeId=true) {
  return (
    (includeId ? '#' + d.id + ' · ' : '') +
    d.slot +
    ' ' +
    (d.index + 1) +
    ' · ' +
    d.effects.map((e) => SPECIAL_DICE[e.type].name + ' ' + e.level).join(' + ')
  );
}
export function Risk({ state: s }: { state: GameState }) {
  if ((s.rulesRevision ?? 1) < 21) return null;
  const { goods, tax, chance } = risk(s);
  const dice = manifest(s);
  if (!goods && !tax && !dice.length && !currentQuest(s)?.cartel) return null;
  const adjustment = -(s.quests?.favor.police ?? 0) * policy.favor;
  const stopped = s.npcProgression.patrol?.suppressed;
  return (
    <details className="quest-contract camp-risk">
      <summary>Police Detection — {chance}%</summary>
      <p>Chance of being stopped by Police when traveling.</p>
      {dice.map(d => <div key={d.id}>
        {contrabandTypes.filter(type=>d.levels[type]).map(type=><div key={type}>
          {SPECIAL_DICE[type].name} · Lv. {d.levels[type]} · {d.slot==='storage' ? 'Storage +0%' :
            'D'+(d.index+1)+' +'+(policy.component+policy.perLevel*d.levels[type])+'%'}
        </div>)}
      </div>)}
      {tax>0 && <div>Tax Evasion +{tax}%</div>}
      {!stopped && !!(goods+tax) && !!adjustment && <div>Police relations {adjustment>0?'+':''}{adjustment}%</div>}
      {stopped && <p>Police defeated this Chapter. Detection resumes next Chapter.</p>}
      <strong>Total {chance}%</strong>
    </details>
  );
}
export function Handover({
  state,
  q,
  submit,
  act,
  busy,
}: {
  state: GameState;
  q: Quest;
  submit: (a: Action) => void;
  act: (t: QuestAction['type']) => void;
  busy: boolean;
}) {
  const [inspect, show] = useState<number>();
  const review = q.cartel!.review!,
    keep = review.decision === 'keep',
    quote = cartelQuote(q);
  if(q.cartel!.surrendered)return <Stack><p>Shipment surrendered to Police. No payment or Item.</p>
    <Button disabled={busy} onClick={()=>act('SETTLE_QUEST')}>Finish delivery</Button></Stack>;
  if((state.rulesRevision ?? 1) >= 29&&q.arrival&&!review.dice.length&&!keep)return <Stack className="quest-contract">
    <h2>Missing shipment</h2>
    <p>No Contraband remains to deliver. No payment or Item.</p>
    <p className="quest-risk">The Cartel will remember the loss.{(state.quests?.favor.cartel ?? 0)-1<=policy.retaliation && ' Expect the Enforcer.'}</p>
    <Button disabled={busy} onClick={()=>act(review.decision?'SETTLE_QUEST':'REVIEW_HANDOVER')}>
      {review.decision?'Continue to Camp':'Report loss'}
    </Button>
  </Stack>;
  return (
    <Stack gap="xs" className="quest-contract">
      <h2>Special Delivery</h2>
      <dl className="quest-requirements">
        {contrabandTypes.map((t) => {
          const n = q.terms.requirements.find((a) => a.id === t)?.required ?? 0,
            v = keep ? 0 : quote.levels[t];
          return (
            <div key={t}>
              <dt>{SPECIAL_DICE[t].name}</dt>
              <dd>
                {v} / {n} {v < n ? '· missing ' + (n - v) : ''}
              </dd>
            </div>
          );
        })}
      </dl>
      {!review.decision ? (
        <>
          <Button
            disabled={busy}
            variant="light"
            onClick={() => submit({ ...questCommand(q, 'SELECT_SPECIMEN'), all: true })}
          >
            Select all
          </Button>
        </>
      ) : null}
      {!keep && (
        <ul className="caravan-dice">
          {(review.decision ? quote.dice : review.dice).map((d) => (
            <li key={d.id}>
              <button type="button" aria-label={'Inspect ' + label(d,false)} onClick={() => show(d.id)}>
                <small>
                  {d.slot} {d.index + 1}
                </small>
                <DieEffectsLabel effects={state.diceInventory.instances[d.id].effects} />
              </button>
              {!review.decision && (
                <input
                  type="checkbox"
                  aria-label={'Deliver ' + label(d,false)}
                  disabled={busy}
                  checked={review.selected.includes(d.id)}
                  onChange={() => submit({ ...questCommand(q, 'SELECT_SPECIMEN'), dieId: d.id })}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {inspect !== undefined && (
        <CollectibleDetails
          board={state}
          die={state.diceInventory.instances[inspect]}
          displayedFace={state.diceInventory.instances[inspect].value}
          animatedDice
          liveRuntime={false}
          onClose={() => show(undefined)}
        />
      )}
      <b>
        {keep ? 'Keep everything' : quote.dice.length + (quote.dice.length === 1 ? ' whole Die' : ' whole Dice') + ' removed, including all Forged effects'} ·{' '}
        {keep ? 0 : quote.gold} Gold · {!keep && quote.complete ? 'Choose ' + q.allowance + (q.allowance === 1 ? ' Item' : ' Items') : 'No Item'}
      </b>
      {q.arrival && <small>Full contract · {q.terms.expectedGold} Gold and 1 Item</small>}
      <small>
        {q.arrival?'Only requested levels earn Gold. Entire selected Dice and their other effects leave your inventory.':'Only permanent Contraband earns payment. No appreciation. Full shipment pays double value, including extras.'}
      </small>
      {(keep || !quote.complete) && (
        <p className="quest-risk">
          The contract will fail. {keep ? 'Refusal seriously damages trust. ' : ''}The Enforcer may come to
          collect.
        </p>
      )}
      <Group justify="center">
        {review.decision ? (
          <>
            <Button variant="default" disabled={busy} onClick={() => act('CANCEL_QUEST_DECISION')}>
              Back
            </Button>
            <Button
              color={keep ? 'red' : 'yellow'}
              disabled={busy}
              onClick={() => act(keep ? 'REFUSE_QUEST' : 'SETTLE_QUEST')}
            >
              {keep ? 'Confirm refusal' : 'Confirm delivery'}
            </Button>
          </>
        ) : (
          <>
            <Button disabled={busy} variant="default" onClick={() => act('REVIEW_REFUSAL')}>
              Refuse delivery
            </Button>
            <Button
              disabled={busy || (!!review.dice.length && !quote.dice.length)}
              onClick={() => act('REVIEW_HANDOVER')}
            >
              {review.dice.length ? 'Review delivery' : 'Report loss'}
            </Button>
          </>
        )}
      </Group>
    </Stack>
  );
}
export function Police({ state: s, submit }: { state: GameState; submit: (a: Action) => void }) {
  const [review, setReview] = useState(false);
  const decide = (choice: 'attack' | 'run' | 'surrender') =>
    submit({ type: 'POLICE', choice, token: s.routing!.gate!.token });
  const dice = seized(s);
  return (
    <FocusTrap active>
      <section className="quest-encounter" role="dialog" aria-label="Police interception" aria-modal="true">
        <CharacterStage id="police" pose="idle">
          <Stack className="quest-contract" gap="xs">
            <h2>{review ? 'Confirm surrender' : 'Police interception'}</h2>
            {!review && (
              <>
                <p>
                  Run · {policy.escape * 100}% escape. Evading costs trust. On failure the Police act first.
                </p>
                <p>
                  Attack · Act first. Win to {s.shop?.road?'':'clear this Round and '}stop patrols this Chapter. Lose and risk 1 Heart and confiscation before the Round.
                </p>
              </>
            )}
            <p>
              Surrender · Avoid battle and earn Police trust. End Tax Evasion
              {currentQuest(s)?.cartel ? ' and abandon Special Delivery without pay' : ''}.{' '}
              {dice.length || currentQuest(s)?.cartel ? 'The Cartel will remember.' : ''}
            </p>
            <b>Confiscation · {dice.length} whole {dice.length===1?"Die":"Dice"}, all attached effects, no payment. Storage protected.</b>
            {dice.map((d) => (
              <div key={d.id}>{label(d)}</div>
            ))}
            <Group justify="center">
              {review ? (
                <>
                  <Button variant="default" onClick={() => setReview(false)}>
                    Back
                  </Button>
                  <Button color="red" onClick={() => decide('surrender')}>
                    Confirm surrender
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={() => decide('run')}>Run</Button>
                  <Button color="red" onClick={() => decide('attack')}>
                    Attack
                  </Button>
                  <Button variant="default" onClick={() => setReview(true)}>
                    Surrender
                  </Button>
                </>
              )}
            </Group>
          </Stack>
        </CharacterStage>
      </section>
    </FocusTrap>
  );
}
