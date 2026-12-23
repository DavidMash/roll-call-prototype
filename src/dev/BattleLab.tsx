import {reviewEducation} from './educationFixtures';
import { impactMs, zoneImpact } from './battleClimax';
import { AP_FLIGHT_MS } from './battleEnergy';
import { FLAMES } from '../game/flames';
import { battleFrames, beatMs } from './battleScoring';
import { useEffect, useMemo, useState } from 'react';
import {
  actionCost,
  CompetitiveBattle,
  battleActors,
  scorePosition,
  type BattleAction,
} from '../game/battle';
import { battlePlays } from '../game/battleAvailability';
import {
  authoredBattle,
  prepareFormation,
  equipHuman,
  playtestBuild,
  tours,
  finishFixture,
  configuredBattle,
  fixtureSettings,
  presets,
  type FixtureSettings,
  type Preset,
} from './battleFixtures';
import { RiveDiceProvider, useSharedRiveDiceFile } from '../RiveDice';
import { RosterEditor } from '../DiceAnimationTester';
import { isRoundOpeningRoll, createOpeningThrowPresentation } from '../game/openingThrow';
import { DiceRow } from '../components/DiceRow';
import { formatExactScore } from '../game/copy';
import { activeFace, distinctDieOutcomes } from '../game/dice';
import { HANDS, ALL_HAND_IDS } from '../game/hands';
import { cherryBombScore, ITEMS } from '../game/items';
import { SPECIAL_DICE } from '../game/specialDice';
import { currentQuest } from '../game/quests';
import { burnItDownChargeGain } from '../game/flameScaling';
import { exactRatioNumber, stringifyExactJson } from '../game/scoreMath';
import type { DiceDisplay } from '../uiSettings';
import type { GameEvent } from '../game/types';
import type { ParticipantId } from '../game/participantScope';
import { NpcControls, initialMode, initialTier, type Mode, type Speed } from './NpcControls';
import type { Tier } from '../game/npcController';
import type { BattleCommand } from '../game/battle';
import { BattleUpgradesPanel } from './BattleUpgradesPanel';
import { quickenFactor } from '../game/battleUpgrades';
import { rightHand } from '../game/hands';
import { CombatEditor } from './CombatEditor';
import { combatProfiles, strategies, type Profile } from '../game/combatProfiles';
import './battleLab.css';

import { reduced, cinematic, usePresentation } from './battlePresentation';
import { BattlePreview, previewStart } from './BattlePreview';
const integrated = location.pathname.startsWith('/battle-integration');
const previewRoute = integrated || location.pathname.replace(/\/$/, '') === '/battle-preview';
const key = integrated ? 'roll-call.dev.battle-integration' : previewRoute ? 'roll-call.dev.battle-preview.v1' : 'roll-call.dev.battle-lab.v1';
function load() {
  const params = new URLSearchParams(location.search);
  const name =
    presets.find((p) => p === params.get('preset')) ??
    (
      {
        Wanderer: 'Beginner opponent',
        Hunter: 'Equal boards',
        Police: 'Police-inspired',
        Enforcer: 'Enforcer-inspired',
        Manual: 'Equal boards',
      } as const
    )[initialMode()];
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (stored?.url === location.search)
      return {
        settings: stored.settings as FixtureSettings,
        battle: CompetitiveBattle.restore(stored.snapshot),
        opening: [] as GameEvent[],
      };
  } catch {
    // A damaged local lab replay does not affect ordinary saves.
  }
  const character = (params.get('character') ||
    (previewRoute && !params.has('preset') && !params.has('build') ? 'Hunter' : '')) as Profile;
  const level = Number(params.get('level') || 10);
  const education=character==='Wanderer'&&params.has('education')&&Number.isSafeInteger(level)&&level>0?
    reviewEducation(params.get('education'),authoredBattle(character,level,'review').opponent.dice.length):undefined;
  const fallback =
    Object.hasOwn(combatProfiles, character) && Number.isSafeInteger(level) && level > 0
      ? authoredBattle(character, level, params.get('gear') || 'standard',education)
      : fixtureSettings(name);
  if (previewRoute && fallback.combat?.character === 'Enforcer' && level >= 10 && params.has('formation')) {
    prepareFormation(fallback, params.get('formation')!);
  }
  const tour = params.get('tour');
  if (previewRoute && tour && Object.hasOwn(tours, tour)) playtestBuild(fallback, tour as keyof typeof tours);
  else equipHuman(fallback, params.get('build') ?? 'basic');
  if (previewRoute) finishFixture(fallback, params.get('finish'));
  const sample = params.get('flame');
  if (previewRoute && sample && Object.hasOwn(FLAMES, sample))
    fallback.flames = [{ type: sample as keyof typeof FLAMES, investment: 50 }];
  fallback.upgrades = { quicken: Number(params.get('q') ?? fallback.upgrades.quicken),
    flurry: params.has('flurry') ? params.get('flurry') === '1' : fallback.upgrades.flurry };
  const strategy = strategies.find((s) => s === params.get('strategy'));
  if (fallback.combat && strategy) fallback.combat.strategy = strategy;
  if (params.has('seed')) fallback.seed = params.get('seed')!;
  if (previewRoute && params.has('rivalScore')) fallback.opponent.score = params.get('rivalScore')!;
  if (params.has('lead')) fallback.human.score = params.get('lead')!;
  if (params.get('first') === 'opponent') fallback.first = 'opponent';
  for (const id of battleActors)
    if (params.has(id + 'AP')) fallback.baseAP[id] = Number(params.get(id + 'AP'));
  if (params.has('zone')) fallback.zone = params.get('zone')!;
  if (params.has('scale')) {
    fallback.scale = Number(params.get('scale'));
    fallback.zone = '';
  }
  try {
    const settings: FixtureSettings = params.has('config') ? JSON.parse(params.get('config')!) : fallback;
    const battle = new CompetitiveBattle(configuredBattle(settings));
    if (previewRoute && previewStart(battle, params)) return { settings, battle, opening: [] as GameEvent[] };
    return { settings, battle, opening: battle.events.flatMap((r) => r.events) };
  } catch {
    const clean: FixtureSettings = fixtureSettings(name);
    return {
      settings: clean,
      battle: new CompetitiveBattle(configuredBattle(clean)),
      opening: [] as GameEvent[],
    };
  }
}
export default function BattleLab({integration}: {integration?: {
  cinematic?: boolean;
  king?: boolean;
  saving?: boolean;
  instant?: boolean;
  session: ReturnType<typeof load>;
  receipt: () => import('../game/runBattle').BattleReceipt | undefined;
  controller: import('../game/npcController').ControllerConfig;
  commit: (command: BattleCommand) => void;
  continueRun: () => void;
}} = {}) {
  const reviewing = !!integration || previewRoute;
  const [session, setSession] = useState(() => integration?.session ?? load());
  const { battle, settings } = session;
  const [version, render] = useState(0),
    [draft, setDraft] = useState(() => JSON.stringify(settings, null, 2));
  const [notice, setNotice] = useState(reviewing && session.battle.flurryTriggered ? 'Flurry · +1 AP' : '');
  const [detail, inspect] = useState<{ actor: ParticipantId; id: number } | null>(null);
  const [numbers, setNumbers] = useState<DiceDisplay>(
    reviewing && new URLSearchParams(location.search).has('numbers') ? 'numerals' : 'pips',
  );
  const showOpening = reviewing && (cinematic || !!integration?.cinematic);
  const [instant, setInstant] = useState(
    () =>
      integration?.instant || (!showOpening && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      (reviewing && new URLSearchParams(location.search).get('speed') === 'Instant'),
  );
  const [mode, setMode] = useState<Mode>(() =>
      integration ? integration.controller.profile : new URLSearchParams(location.search).has('npc') && (!reviewing || initialMode() !== 'Manual')
        ? initialMode()
        : (settings.combat?.character ?? (reviewing ? 'Hunter' : initialMode())),
    ),
    [tier, setTier] = useState(() =>
      integration ? integration.controller.tier : new URLSearchParams(location.search).has('tier')
        ? initialTier(initialMode())
        : (settings.combat?.tier ?? initialTier(initialMode())),
    );
  const [speed, setSpeed] = useState<Speed>(() =>
    integration?.instant || (!showOpening && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    (reviewing && new URLSearchParams(location.search).get('speed') === 'Instant')
      ? 'Instant'
      : reviewing && new URLSearchParams(location.search).get('speed') === 'Accelerated'
        ? 'Accelerated'
        : 'Standard',
  );
  const [actionLabel, setActionLabel] = useState<string>();
  const [npcDice, highlight] = useState<number[]>([]),
    [npcPlay, showPlay] = useState<Extract<BattleAction, { type: 'PLAY' }>>(),
    [playingHand, setPlayingHand] = useState(false),
    [epoch, restart] = useState(0);
  const [viewLock, setViewLock] = useState(reviewing && new URLSearchParams(location.search).has('pause'));
  const [queue, play] = useState<readonly GameEvent[]>(reviewing ? [] : session.opening);
  // The command has already settled. Hold its old board only for the outgoing spark.
  const [payment, pay] = useState<{ action: BattleAction; before: typeof boards; flurry: boolean }>();
  const [launching, setLaunching] = useState(false);
  const locked = (launching || !!queue.length) && !instant;
  const scene = usePresentation(
    battle,
    showOpening ? session.opening : [],
    reviewing,
    speed,
    locked,
    false, battle, false,
    (['human', 'opponent'] as const).filter(id => battle.status(id).stage === 'finished'),
  );
  useEffect(() => {
    if (!integration && reviewing && session.opening.length)
      sessionStorage.setItem(
        key,
        JSON.stringify({ settings, url: location.search, snapshot: battle.serialize() }),
      );
  }, [session]);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [editing, setEditing] = useState<ParticipantId | null>(null);
  const [outcomeIndex, setOutcomeIndex] = useState(0);
  const file = useSharedRiveDiceFile();
  useEffect(() => {
    if (
      (!launching && !queue.length) ||
      (reviewing && (scene.hidden || scene.paused) && !instant) ||
      (!instant && !launching && isRoundOpeningRoll(queue[0]))
    )
      return;
    const peer = queue[0]?.participant?.participantId === 'human' ? boards.opponent : boards.human;
    const impact = reviewing && !reduced() && zoneImpact(queue[0], peer.board.score, battle.endZone);
    const timer = window.setTimeout(
      () => (launching ? setLaunching(false) : play((rest) => (instant ? [] : rest.slice(1)))),
      instant
        ? 0
        : reviewing
          ? launching
            ? AP_FLIGHT_MS * scene.rate
            : beatMs(queue[0], scene.rate) + (impact ? impactMs * scene.rate : 0)
          : mode !== 'Manual' && speed === 'Accelerated'
            ? 16
            : 65,
    );
    return () => clearTimeout(timer);
  }, [launching, queue, instant, mode, speed, scene.hidden, scene.paused]);
  const frame = instant || launching ? undefined : queue[0];
  const boards = useMemo(
    () => ({ human: battle.inspect('human'), opponent: battle.inspect('opponent') }),
    [battle, version],
  );
  const actor = battle.active,
    board = boards[actor].board,
    result = battle.result;
  const selected = boards[actor].selection.dieIds;
  const options = useMemo(
    () => (reviewing || (actor === 'opponent' && mode !== 'Manual') ? [] : battlePlays(board, selected)),
    [board, selected, actor, mode],
  );
  const token = { ...battle.scope(actor), turn: battle.turn, sequence: battle.sequence };
  const status = battle.status(actor);
  const scores = { human: boards.human.board.score, opponent: boards.opponent.board.score };
  if (frame?.board && frame.participant && frame.participant.participantId !== 'ally') scores[frame.participant.participantId] = frame.board.score;
  const delta = scores.human - scores.opponent;
  const displayedPlays = useMemo(() => {
    if (reviewing) return [];
    if ((actor === 'opponent' && mode !== 'Manual') || result || status.stage === 'decision') return [];
    return board.participant!.availableHands.flatMap((hand) => {
      const matches = options.filter((action) => action.hand === hand);
      const chosen =
        matches.find((action) => selected.length > 0 && action.dieIds.length === selected.length) ??
        matches[0];
      if (!chosen) return [];
      return matches
        .filter(
          (action) =>
            action.dieIds.length === chosen.dieIds.length &&
            action.dieIds.every((id, i) => id === chosen.dieIds[i]),
        )
        .map((action) => ({
          action,
          preview: battle.preview(actor, hand, action.dieIds, action.qualificationClaims),
          claim: action.qualificationClaims
            ?.map((c) => SPECIAL_DICE[c.effect].name + ' D' + (c.dieId + 1))
            .join(', '),
        }));
    });
  }, [board, selected, battle, actor, options, result?.outcome, status.stage, mode]);
  const who = (id: ParticipantId) =>
    id === 'opponent' && mode !== 'Manual' ? 'The ' + mode : battle.name(id);
  const automated = actor === 'opponent' && mode !== 'Manual';
  function send(action: BattleAction) {
    if (automated) return;
    // Explicit review fixture only. Record the same full-strength decision on every replay.
    if (reviewing && actor === 'human' && settings.quickDecision && action.type === 'PLAY')
      action = { ...action, decisionMs: 750 };
    commit({ ...token, action });
  }
  function commit(command: BattleCommand) {
    if (integration?.saving || locked || scene.busy) return 'Playback is resolving.';
    const reply = battle.submit(command);
    const loss = reply.events.find(e => e.wagerRemoval);
    setNotice(reply.error ?? (loss?.wagerRemoval ? loss.message + ' · −' +
      String(loss.wagerRemoval.before - loss.wagerRemoval.after) : reply.flurry ? 'Flurry · +1 AP' : ''));
    if (reply.error) return reply.error;
    integration?.commit(command);
    const paid = reviewing && !instant && !reduced() && actionCost(command.action) > 0;
    pay(paid ? { action: command.action, before: boards, flurry: !!reply.flurry } : undefined);
    setLaunching(paid);
    setOutcomeIndex(0);
    setPlayingHand(command.action.type === 'PLAY');
    play(instant ? [] : reviewing ? battleFrames(reply.events, command.action) : reply.events);
    render((v) => v + 1);
    if (!integration) sessionStorage.setItem(
      key,
      JSON.stringify({ settings, url: location.search, snapshot: battle.serialize() }),
    );
    return null;
  }
  function changeController(m: Mode, t: Tier) {
    const url = new URL(location.href);
    if (m === 'Manual') {
      url.searchParams.set('npc', 'Manual');
      url.searchParams.delete('tier');
    } else {
      url.searchParams.set('npc', m);
      url.searchParams.set('tier', String(t));
    }
    // Keep the loadout when changing just the controller.
    url.searchParams.set('preset', settings.name);
    history.replaceState(null, '', url);
    setMode(m);
    setTier(t);
    if (!integration) sessionStorage.setItem(
      key,
      JSON.stringify({ settings, url: location.search, snapshot: battle.serialize() }),
    );
  }
  function launch(next: FixtureSettings, controller = mode, intelligence = tier) {
    try {
      const b = new CompetitiveBattle(configuredBattle(next));
      const url = new URL(location.href);
      url.search = '';
      url.searchParams.set('preset', next.name);
      if (JSON.stringify(next) !== JSON.stringify(fixtureSettings(next.name)))
        url.searchParams.set('config', JSON.stringify(next));
      setMode(controller);
      setTier(intelligence);
      if (controller !== 'Manual' || next.combat) {
        url.searchParams.set('npc', controller);
        url.searchParams.set('tier', String(intelligence));
      }
      history.replaceState(null, '', url);
      sessionStorage.removeItem('roll-call.dev.npc.' + (reviewing ? 'preview:' : '') + location.search);
      restart((v) => v + 1);
      sessionStorage.removeItem(key);
      setSession({ settings: next, battle: b, opening: [] });
      setDraft(JSON.stringify(next, null, 2));
      inspect(null);
      setOutcomeIndex(0);
      setNotice('');
      play(instant || reviewing ? [] : b.events.flatMap((r) => r.events));
      render((v) => v + 1);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    }
  }
  function finishOpening(event: GameEvent | null) {
    play((rest) => (event && rest[0] === event ? rest.slice(1) : rest));
  }
  function setupControls() {
    let value: FixtureSettings;
    try {
      value = JSON.parse(draft);
    } catch {
      return null;
    }
    if (!value.human?.hands || !value.opponent?.hands) return null;
    const update = (next: FixtureSettings) => setDraft(JSON.stringify(next, null, 2));
    return (
      <fieldset>
        <legend>Encounter setup</legend>
        <div className="battle-fields">
          <label>
            Encounter seed
            <input value={value.seed} onChange={(e) => update({ ...value, seed: e.target.value })} />
          </label>
          <label>
            End Zone %
            <input
              type="number"
              min="1"
              value={value.scale ?? 100}
              onChange={(e) => update({ ...value, scale: Number(e.target.value), zone: '' })}
            />
          </label>
          <label>
            Exact End Zone override
            <input value={value.zone ?? ''} onChange={(e) => update({ ...value, zone: e.target.value })} />
          </label>
          <label>
            Starting participant
            <select
              value={value.first}
              onChange={(e) => update({ ...value, first: e.target.value as ParticipantId })}
            >
              <option value="human">Player</option>
              <option value="opponent">Opponent</option>
            </select>
          </label>
          <label>
            Reference Goal
            <input
              inputMode="numeric"
              value={value.referenceGoal}
              onChange={(e) => update({ ...value, referenceGoal: e.target.value })}
            />
          </label>
        </div>
        {battleActors.map((id) => (
          <details key={id}>
            <summary>{who(id)} resources and scorecard</summary>
            <label>
              Base AP
              <input
                type="number"
                min="1"
                value={value.baseAP?.[id] ?? 1}
                onChange={(e) =>
                  update({ ...value, baseAP: { ...value.baseAP, [id]: Number(e.target.value) } })
                }
              />
            </label>
            <div className="battle-fields">
              {(['rerolls', 'gold', 'temper'] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    min={0}
                    value={value[id][k]}
                    onChange={(e) =>
                      update({ ...value, [id]: { ...value[id], [k]: Number(e.target.value) } })
                    }
                  />
                </label>
              ))}
            </div>
            {ALL_HAND_IDS.map((hand) => (
              <div key={hand} className="battle-hand-setting">
                <label>
                  <input
                    type="checkbox"
                    checked={value[id].hands.includes(hand)}
                    onChange={(e) =>
                      update({
                        ...value,
                        [id]: {
                          ...value[id],
                          hands: e.target.checked
                            ? [...value[id].hands, hand]
                            : value[id].hands.filter((h) => h !== hand),
                          used: value[id].used.filter((h) => h !== hand),
                        },
                      })
                    }
                  />{' '}
                  {HANDS[hand].name}
                </label>
                {value[id].hands.includes(hand) && (
                  <input
                    aria-label={who(id) + ' ' + HANDS[hand].name + ' training'}
                    type="number"
                    min={1}
                    value={value[id].training[hand] ?? 1}
                    onChange={(e) =>
                      update({
                        ...value,
                        [id]: {
                          ...value[id],
                          training: { ...value[id].training, [hand]: Number(e.target.value) },
                        },
                      })
                    }
                  />
                )}
              </div>
            ))}
          </details>
        ))}
      </fieldset>
    );
  }
  function editRoster(id: ParticipantId) {
    let value: FixtureSettings;
    try {
      value = JSON.parse(draft);
    } catch {
      return <p>Correct the configuration JSON to edit Dice.</p>;
    }
    if (!value[id]?.dice) return null;
    return (
      <RiveDiceProvider riveFile={file.riveFile} status={file.status}>
        <RosterEditor
          embedded
          fileStatus={file.status}
          seed={value.seed}
          setSeed={(seed) => setDraft(JSON.stringify({ ...value, seed }, null, 2))}
          start={() => launch(value)}
          loadout={value[id].dice.map((die, editorId) => ({
            editorId,
            effects: die.map(([type, level]) => ({ type, level })),
          }))}
          setLoadout={(dice) =>
            setDraft(
              JSON.stringify(
                {
                  ...value,
                  [id]: {
                    ...value[id],
                    ranks: undefined,
                    dice: dice.map((d) => d.effects.map((e) => [e.type, e.level])),
                  },
                },
                null,
                2,
              ),
            )
          }
        />
      </RiveDiceProvider>
    );
  }
  function control(action: BattleAction, label: string, showDisabled = false) {
    const why = battle.error(battle.command(action));
    if (why && !showDisabled) return null;
    return (
      <button
        key={JSON.stringify(action)}
        title={why ?? undefined}
        disabled={locked || !!why}
        onClick={() => send(action)}
      >
        {label}
      </button>
    );
  }
  const quest = currentQuest({ quests: boards[actor].quests });
  const single = board.dice.find((d) => selected.length === 1 && d.id === selected[0]);
  const outcomes = single ? distinctDieOutcomes(single) : [];
  const prediction = outcomes[outcomeIndex] ?? outcomes[0];
  const journal = useMemo(
    () => (reviewing && !toolsOpen ? [] : battle.eventSummary),
    [battle, token.sequence, toolsOpen],
  );
  const tools = (
    <>
      {' '}
      <header>
        <div>
          <small>ROLL CALL / DEVELOPMENT</small>
          <h1>Battle lab</h1>
        </div>
        <label>
          Scenario
          <select
            aria-label="Scenario"
            value={settings.combat ? 'authored' : settings.name}
            onChange={(e) => launch(fixtureSettings(e.target.value as Preset))}
          >
            {settings.combat && (
              <option value="authored" disabled>
                Character battle
              </option>
            )}
            {presets.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      </header>
      <CombatEditor key={'gear' + epoch} settings={settings} board={boards.opponent.board} launch={launch} />
      <BattleUpgradesPanel
        key={'upgrades' + epoch}
        battle={battle}
        base={settings.baseAP?.human ?? 1}
        upgrades={settings.upgrades}
        apply={(upgrades) => launch({ ...settings, upgrades })}
      />
      <NpcControls
        combat={integration?.controller.combat ?? settings.combat}
        key={epoch}
        battle={battle}
        mode={mode}
        tier={tier}
        speed={speed}
        choreography={reviewing}
        locked={!!integration?.saving || locked || (reviewing && (viewLock || scene.busy || scene.hidden))}
        change={changeController}
        setSpeed={(s) => {
          setSpeed(s);
          setInstant(s === 'Instant');
        }}
        submit={commit}
        highlight={(ids, play, label) => {
          setActionLabel(label);
          highlight(ids);
          if (reviewing) showPlay(play);
        }}
      />
    </>
  );
  const footer = (
    <>
      {' '}
      <footer>
        <details onToggle={(e) => setToolsOpen(e.currentTarget.open)}>
          <summary>Development controls</summary>
          <label>
            Dice display
            <select value={numbers} onChange={(e) => setNumbers(e.target.value as DiceDisplay)}>
              <option value="pips">Pips</option>
              <option value="numerals">Numbers</option>
            </select>
          </label>
          <label>
            <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} /> Instant
            playback
          </label>
          <p>
            Edit Dice as lists of effect and level pairs. An empty list creates a Basic Die. Applying the
            configuration updates the shareable URL.
          </p>
          {toolsOpen && setupControls()}
          <div>
            {battleActors.map((id) => (
              <button key={id} onClick={() => setEditing(editing === id ? null : id)}>
                Edit {who(id).toLowerCase()} Dice
              </button>
            ))}
          </div>
          {editing && editRoster(editing)}
          <details>
            <summary>Advanced configuration JSON</summary>
            <label>
              Encounter configuration
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
          </details>
          <button
            onClick={() => {
              try {
                launch(JSON.parse(draft));
              } catch {
                setNotice('Invalid configuration JSON.');
              }
            }}
          >
            Apply configuration
          </button>
          <button onClick={() => launch(settings)}>Reset battle</button>
        </details>
        <details>
          <summary>Resolution diagnostics</summary>
          <pre>
            {stringifyExactJson(
              {
                turn: battle.turn,
                actor,
                sequence: battle.sequence,
                status: Object.fromEntries(battleActors.map((id) => [id, battle.status(id)])),
                scores,
                result,
                journal,
              },
              2,
            )}
          </pre>
        </details>
      </footer>
    </>
  );
  const abilities = (
    <>
      {' '}
      {single && (
        <>
          {control({ type: 'INVOKE_CHAMELEON', dieId: single.id }, 'Invoke Chameleon')}
          {control({ type: 'DEPLOY_TANK', dieId: single.id }, 'Deploy Tank')}
          {control({ type: 'FEED_FURNACE', dieId: single.id, amount: 1 }, 'Feed Furnace · 1G')}
          {prediction && (
            <>
              <label>
                Roll prediction
                <select value={outcomeIndex} onChange={(e) => setOutcomeIndex(Number(e.target.value))}>
                  {outcomes.map((o, i) => (
                    <option key={i} value={i}>
                      {o.rank}
                    </option>
                  ))}
                </select>
              </label>
              {control(
                {
                  type: 'MANUAL_REROLL',
                  dieIds: selected,
                  magicChoices: [{ dieId: single.id, outcome: prediction }],
                },
                'Magic reroll',
              )}
              {control(
                {
                  type: 'ACTIVATE_LIGHTNING_STRIKE',
                  predictions: [{ dieId: single.id, outcome: prediction }],
                },
                'Lightning Strike',
              )}
            </>
          )}
        </>
      )}
      {(
        [
          'TOGGLE_CHARGE',
          'ACTIVATE_BRIBERY',
          'ACTIVATE_GREASE_THE_ENGINE',
          'ACTIVATE_DARE_DEVIL',
          'ACTIVATE_BURN_IT_DOWN',
        ] as const
      ).map((type, i) =>
        control(
          { type },
          [
            'Toggle Charge',
            'Bribery',
            'Grease the Engine',
            'Dare Devil',
            'Burn It Down · ×' +
              burnItDownChargeGain(
                board.flameSlots.find((f) => f?.type === 'burnItDown')?.investedGold ?? 0,
                Math.min(1, exactRatioNumber(board.score, BigInt(settings.referenceGoal))),
              ),
          ][i],
        ),
      )}
      {board.itemInventory.slots
        .filter((i) => i?.state === 'held')
        .map((i) => {
          if (!i) return null;
          const definition = ITEMS[i.type];
          const label =
            i.type === 'cherryBomb'
              ? 'Cherry Bomb · +' + formatExactScore(cherryBombScore(BigInt(settings.referenceGoal)))
              : i.type === 'hotIron'
                ? 'Hot Iron · 25 Temper if your next Hand takes the lead'
                : definition.name;
          if (definition.target === 'hand')
            return board.participant!.availableHands.map((hand) =>
              control(
                { type: 'ACTIVATE_ITEM', itemId: i.id, target: { kind: 'hand', hand } },
                label + ' · ' + HANDS[hand].name,
              ),
            );
          if (definition.target === 'ember')
            return board.flameSlots.flatMap((f) =>
              f
                ? [
                    control(
                      {
                        type: 'ACTIVATE_ITEM',
                        itemId: i.id,
                        target: { kind: 'ember', flameInstanceId: f.instanceId },
                      },
                      label + ' · ' + f.type,
                    ),
                  ]
                : [],
            );
          return control({ type: 'ACTIVATE_ITEM', itemId: i.id }, label, true);
        })}
      {quest?.hunt?.pendingRound !== undefined &&
        (['sell', 'leave'] as const).map((decision) =>
          control(
            { type: 'RESOLVE_PELT', decision, questId: quest.id, round: quest.hunt!.pendingRound! },
            decision === 'sell' ? 'Sell Pelt' : 'Leave Pelt',
          ),
        )}
      {board.flameSlots.some(f => f?.type === 'allIn') && board.participant?.pressure &&
        control({type:'TOGGLE_ALL_IN'}, (board.scoreWagers.allInArmed ? 'Disarm' : 'Arm') +
          ' All In · Target ' + String(board.participant.pressure.target), true)}
      {status.wager && <>
        <span>Double or Nothing · {HANDS[battle.wagerDecision!.offer.hand].name}
          {battle.wagerDecision!.danger && ' · Accepting this wager will leave you facing Knockout.'}
          {battle.wagerDecision!.blocked && ' No recovery action remains.'}</span>
        {control({type:'ACCEPT_DOUBLE_OR_NOTHING'},'Accept wager',true)}
        {control({type:'DECLINE_DOUBLE_OR_NOTHING',reason:'ignored'},'Keep Score')}
      </>}
      {quest?.hunt?.pendingRound !== undefined &&
        board.itemInventory.slots
          .filter((i) => i?.state === 'held')
          .map(
            (i) =>
              i &&
              control(
                {
                  type: 'RESOLVE_PELT',
                  decision: 'replace',
                  replacedItemId: i.id,
                  questId: quest.id,
                  round: quest.hunt!.pendingRound!,
                },
                'Sell ' + ITEMS[i.type].name + ' for Pelt',
              ),
          )}
      {control({ type: 'DECLINE_RECOVERY' }, 'Decline recovery')}
    </>
  );
  if (reviewing)
    return (
      <BattlePreview
        king={integration?.king}
        saving={integration?.saving}
        receipt={integration?.receipt()}
        continueRun={integration?.continueRun}
        scene={scene}
        speed={speed}
        actionLabel={actionLabel}
        changeSpeed={(s) => {
          setSpeed(s);
          setInstant(s === 'Instant');
        }}
        key={epoch}
        setNumbers={setNumbers}
        {...{
          settings,
          battle,
          boards: locked && launching && payment ? payment.before : boards,
          payment: locked ? payment : undefined,
          launching,
          frame,
          locked,
          instant,
          mode,
          notice,
          numbers,
          file,
          npcDice,
          npcPlay,
          playingHand,
          send,
          finishOpening,
          tools,
          footer,
          abilities,
          setViewLock,
        }}
        restart={() => {
          sessionStorage.removeItem(key);
          location.reload();
        }}
        stepFrame={() => (launching ? setLaunching(false) : play((rest) => rest.slice(1)))}
        skip={() => {
          setLaunching(false);
          play([]);
        }}
        select={(ids) => {
          const scope = battle.scope('human');
          const error = battle.select(
            scope,
            token.turn,
            token.sequence,
            ids.map((dieId) => ({ ...scope, dieId })),
          );
          if (!error) {
            setOutcomeIndex(0);
            render((v) => v + 1);
            if (!integration) sessionStorage.setItem(
              key,
              JSON.stringify({ settings, url: location.search, snapshot: battle.serialize() }),
            );
          }
        }}
      />
    );
  return (
    <main className="battle-lab">
      {tools}
      <section className="battle-score" aria-label="Competitive score" aria-busy={locked}>
        <div className="battle-scores">
          {(['opponent', 'human'] as const).map((id) => (
            <div key={id}>
              <small>{who(id)}</small>
              <strong>{formatExactScore(scores[id])}</strong>
            </div>
          ))}
        </div>
        <div
          className="battle-track"
          role="meter"
          aria-label="End Zone position"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={scorePosition(scores.human, scores.opponent, battle.endZone)}
        >
          <i style={{ left: scorePosition(scores.human, scores.opponent, battle.endZone) + '%' }} />
        </div>
        <p>
          {delta === 0n
            ? 'Scores tied'
            : (delta > 0n ? 'Player' : 'Opponent') +
              ' leads by ' +
              formatExactScore(delta > 0n ? delta : -delta)}
        </p>
      </section>
      <div style={{ textAlign: 'center', overflowWrap: 'anywhere' }}>
        Δ {delta > 0n ? '+' : ''}
        {String(delta)} · End Zone {String(battle.endZone)}
        {battle.lastStand && delta === battle.difference && (
          <div role="status" style={{ color: '#ffcc80', background: '#541e29', padding: 8 }}>
            <b>{who(actor)} · LAST STAND · ADRENALINE ×2</b>
            <br />
            {battle.required ? String(battle.required) + ' PTS TO SURVIVE' : 'Recovered · use remaining AP'}
          </div>
        )}
        {!result && (
          <div>
            <b>
              {battle.ap.remaining} / {battle.ap.starting} AP
            </b>{' '}
            · 1 AP per Hand, Manual Reroll or Item · other abilities 0 AP
          </div>
        )}
        {result && <b> · {result.reason.toUpperCase()}</b>}
      </div>
      <div className="battle-stage">
        <strong aria-live="polite">{result ? result.outcome.toUpperCase() : who(actor) + '’s turn'}</strong>
        <span>{result ? 'Settlement complete' : 'Turn ' + battle.turn}</span>
      </div>
      {result && (
        <p className="battle-outcome">
          Continue to{' '}
          {result.continuation === 'gameOver'
            ? 'Game Over'
            : result.continuation === 'camp'
              ? 'Camp'
              : 'encounter resolution'}
          . Lives {result.livesBefore} → {result.livesAfter}.
        </p>
      )}
      <div className="battle-boards">
        {(['opponent', 'human'] as const).map((id) => {
          const b = boards[id].board,
            current = !result && actor === id;
          const event = frame?.participant?.participantId === id ? frame : null;
          const visible = event?.board ?? b;
          const opening = isRoundOpeningRoll(event)
            ? createOpeningThrowPresentation(
                battle.scope(id).encounterId,
                { historyV2TimelineId: 1, round: b.round, roundAttemptNumber: 1 },
                event,
              )
            : null;
          return (
            <section
              key={id}
              className={'battle-board ' + id + (current ? ' active' : '')}
              aria-label={who(id) + ' board'}
            >
              <div className="battle-stage">
                <h2>{who(id)}</h2>
                <small>{battle.status(id).stage === 'finished' ? 'FINISHED' : current ? 'ACTIVE' : ''}</small>
              </div>
              <RiveDiceProvider
                participant={battle.scope(id)}
                riveFile={file.riveFile}
                status={file.status}
                showNumbers={numbers === 'numerals'}
              >
                <DiceRow
                  participant={battle.scope(id)}
                  dice={visible.dice}
                  event={event}
                  animated
                  display={numbers}
                  roundState={visible.dieRoundState}
                  openingThrow={opening}
                  beginOpeningThrow={() => true}
                  completeOpeningThrow={() => finishOpening(event)}
                  cancelOpeningThrow={() => finishOpening(event)}
                  selected={current ? (automated ? npcDice : selected) : []}
                  disabled={!current || locked || automated}
                  onClick={(dieId) => {
                    if (current && !locked && !automated) {
                      const ids = selected.includes(dieId)
                        ? selected.filter((i) => i !== dieId)
                        : [...selected, dieId];
                      const scope = battle.scope(id);
                      const error = battle.select(
                        scope,
                        token.turn,
                        token.sequence,
                        ids.map((dieId) => ({ ...scope, dieId })),
                      );
                      setNotice(error ?? '');
                      setOutcomeIndex(0);
                      render((v) => v + 1);
                      if (!error)
                        sessionStorage.setItem(
                          key,
                          JSON.stringify({ settings, url: location.search, snapshot: battle.serialize() }),
                        );
                    }
                  }}
                  onDetails={(dieId) => inspect({ actor: id, id: dieId })}
                />
              </RiveDiceProvider>
              <p>
                {b.manualRerollsRemaining} Rerolls · {b.gold} Gold · {b.temper} Temper
              </p>
              <details>
                <summary>Inspect {who(id).toLowerCase()} board</summary>
                {b.dice.map((d) => (
                  <button key={d.id} onClick={() => inspect({ actor: id, id: d.id })}>
                    Die {d.id} · {activeFace(d).rank}
                  </button>
                ))}
                <p>
                  {b
                    .participant!.availableHands.map(
                      (h) =>
                        HANDS[h].name + ' ' + b.handLevels[h] + (b.consumed.includes(h) ? ' (used)' : ''),
                    )
                    .join(' · ')}
                </p>
              </details>
            </section>
          );
        })}
      </div>
      {detail && (
        <aside aria-label="Die inspection">
          <button onClick={() => inspect(null)}>Close inspection</button>
          <h3>
            {who(detail.actor)} · Die {detail.id}
          </h3>
          <p>
            {boards[detail.actor].inventory.instances[detail.id]?.effects
              .map(
                (e) =>
                  SPECIAL_DICE[e.type].name +
                  ' ' +
                  e.level +
                  (e.type === 'jackpot'
                    ? ' · ' + 3 * e.level + ' Gold when this Die scores in a Hand that takes the lead'
                    : ''),
              )
              .join(' · ') || 'Basic Die'}
          </p>
        </aside>
      )}
      {!result && !automated && (
        <section className="battle-actions">
          <h2>
            {status.stage === 'decision'
              ? status.wager ? 'Double or Nothing' : 'Capture decision'
              : status.stage === 'recovery'
                ? 'Optional recovery'
                : 'Play a Hand'}
          </h2>
          <p>{status.reason}</p>
          <div className="action-grid">
            {displayedPlays.map(({ action, preview, claim }) => (
              <button
                className="hand"
                key={action.hand + (claim ?? '')}
                disabled={locked}
                onClick={() => send(action)}
                title={
                  formatExactScore(preview.score) +
                  ' projected Score' +
                  (preview.projectedLeadChange ? ' · takes the lead' : '') +
                  (preview.wager?.meetsTarget === false ? ' · below All In target before extras' :
                    battle.required && preview.score >= battle.required ? ' · projects recovery' : '')
                }
              >
                Play {HANDS[action.hand].name}
                {claim ? ' · ' + claim : ''}
                {actor === 'human' && (settings.upgrades?.quicken || settings.upgrades?.flurry) && (
                  <small className="upgrade-score" aria-hidden="true">
                    {preview.ordinaryScore !== undefined && rightHand(action.hand)
                      ? String(preview.ordinaryScore) + ' ' + quickenFactor(settings.upgrades.quicken) + ' → '
                      : ''}
                    {String(preview.score)} projected
                    {preview.projectsFlurry ? ' · potential Flurry +1 AP' : ''}
                  </small>
                )}
                {preview.wager && <small> · {String(preview.wager.needed)} needed · {preview.wager.meetsTarget
                  ? 'projected success' : preview.wager.uncertain ? 'short before extras' : 'fails'}</small>}
                {preview.wager?.meetsTarget !== false && battle.required > 0n && preview.score >= battle.required && (
                  <small aria-hidden="true"> · projects recovery</small>
                )}
              </button>
            ))}
          </div>
          <div className="action-grid">
            {control({ type: 'MANUAL_REROLL', dieIds: selected }, 'Reroll selected', true)}
            {abilities}
          </div>
        </section>
      )}
      {notice && <p role={notice.startsWith('Flurry') ? 'status' : 'alert'}>{notice}</p>}
      {footer}
    </main>
  );
}
