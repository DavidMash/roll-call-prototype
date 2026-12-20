import { useLayoutEffect } from 'react';
import { CurrencyTransferProvider, CurrencyTransferLayer, CurrencyTransferController } from './components/CurrencyTransfers';
import { Alert, Badge, Button, Container, Group, NumberInput, Paper, SegmentedControl, Select, Stack, Text, TextInput, Title } from '@mantine/core';
import { GameplayHeader } from './components/TopHud';
import { ItemInventory } from './components/ItemInventory';
import { FlameDetailsModal, type FlameDetailsTarget } from './components/FlameDetailsModal';
import { useMemo, useRef, useState } from 'react';
import { DiceDock } from './components/DiceDock';
import { FaceDetailsModal, type FaceDetailsTarget } from './components/FaceDetailsModal';
import { RoundScreen } from './components/RoundScreen';
import { RoundGoalBar, RoundScoreTransfer } from './components/RoundScoreTransfer';
import { RunActionRow, RunActionRowContext } from './components/RunActionRow';
import { DecisionTimer } from './game/decisionTimer';
import {
  createTesterCollectibleDie, riveActivePoses, type DiceTesterDie,
} from './game/diceAnimationTester';
import { emptySelection, type Selection } from './game/selection';
import { effectMaximumLevel, initialDieRoundRuntime, SPECIAL_DICE, SPECIAL_DIE_TYPES } from './game/specialDice';
import type { Action, Resolution, SpecialDieType } from './game/types';
import {
  inspectRiveDiceContract, RIVE_DIE_VIEW_MODEL, RiveDiceProvider, RiveDieVisual, useSharedRiveDiceFile,
} from './RiveDice';
import { useDiceTesterGame } from './useDiceTesterGame';
import { PLAYBACK_SPEED_OPTIONS } from './uiSettings';
import type { PlaybackSpeed } from './useGame';
import './diceAnimationTester.css';

const initialLoadout = (): DiceTesterDie[] => [
  { editorId: 1, effects: [] },
  { editorId: 2, effects: [{ type: 'clockwork', level: 1 }] },
  { editorId: 3, effects: [{ type: 'chameleon', level: 2 }, { type: 'furnace', level: 1 }, { type: 'magnetic', level: 2 }] },
  { editorId: 4, effects: [{ type: 'bonus', level: 1 }] },
  { editorId: 5, effects: [{ type: 'magic', level: 1 }] },
];

const cloneLoadout = (loadout: readonly DiceTesterDie[]) => structuredClone(loadout) as DiceTesterDie[];

export function RosterEditor({ loadout, setLoadout, seed, setSeed, start, fileStatus, embedded=false }: {
  embedded?: boolean;
  loadout: DiceTesterDie[];
  setLoadout: (next: DiceTesterDie[]) => void;
  seed: string;
  setSeed: (seed: string) => void;
  start: () => void;
  fileStatus: string;
}) {
  const [effectChoice, setEffectChoice] = useState<Record<number, SpecialDieType>>({});
  const nextEditorId = useRef(Math.max(...loadout.map(die => die.editorId), 0) + 1);

  function updateDie(editorId: number, update: (die: DiceTesterDie) => DiceTesterDie) {
    setLoadout(loadout.map(die => die.editorId === editorId ? update(die) : die));
  }
  function addDie() {
    if (loadout.length >= 7) return;
    setLoadout([...loadout, { editorId: nextEditorId.current++, effects: [] }]);
  }
  function removeDie(editorId: number) {
    if (loadout.length <= 1) return;
    setLoadout(loadout.filter(die => die.editorId !== editorId));
  }
  function addEffect(die: DiceTesterDie) {
    const available = SPECIAL_DIE_TYPES.filter(type => !die.effects.some(effect => effect.type === type));
    const chosen = effectChoice[die.editorId] ?? available[0];
    if (!chosen) return;
    updateDie(die.editorId, current => ({ ...current, effects: [...current.effects, { type: chosen, level: 1 }] }));
    setEffectChoice(current => ({ ...current, [die.editorId]: available.find(type => type !== chosen) ?? chosen }));
  }

  const Wrapper = embedded ? 'section' : 'main';
  return <Wrapper className="dice-tester-page" data-testid="dice-animation-tester-editor">
    <Container size={1280} py="xl">
      {!embedded && <Group justify="space-between" align="flex-end" className="dice-tester-heading">
        <div>
          <Text className="dice-tester-kicker">ROLL CALL · RIVE PLAYBACK LAB</Text>
          <Title order={1}>Dice Animation Tester</Title>
          <Text c="dimmed">Build a one-to-seven die roster, then drive every cue through a real test round.</Text>
        </div>
        <Group>
          <Button variant="subtle" color="gray" onClick={() => window.location.assign('/')}>BACK TO TITLE</Button>
          <Button data-testid="start-test-round" onClick={start} disabled={fileStatus === 'failed'}>START TEST ROUND</Button>
        </Group>
      </Group>}

      {fileStatus === 'failed' && <Alert color="red" variant="light" mt="md" role="alert">The Rive dice export could not be loaded.</Alert>}

      <Paper withBorder p="md" mt="lg" className="dice-tester-toolbar">
        <Group justify="space-between" align="end">
          <TextInput label="Round seed" value={seed} onChange={event => setSeed(event.currentTarget.value)}
            data-testid="tester-seed" className="dice-tester-seed" />
          <Group gap="sm">
            <Badge size="lg" variant="light">{loadout.length} / 7 EQUIPPED</Badge>
            <Button variant="default" onClick={addDie} disabled={loadout.length >= 7} data-testid="add-tester-die">ADD DIE</Button>
          </Group>
        </Group>
      </Paper>

      <section className="dice-tester-roster" aria-label="Tester roster">
        {loadout.map((definition, slot) => {
          const die = createTesterCollectibleDie(definition, slot);
          const runtime = initialDieRoundRuntime(die);
          const available = SPECIAL_DIE_TYPES.filter(type => !definition.effects.some(effect => effect.type === type));
          const chosen = effectChoice[definition.editorId] ?? available[0] ?? SPECIAL_DIE_TYPES[0];
          return <Paper withBorder p="md" key={definition.editorId} className="dice-tester-card"
            data-testid={`tester-roster-die-${slot}`}>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <div><Text size="xs" c="dimmed" fw={800}>D{slot + 1}</Text>
                <Title order={3}>{definition.effects.length ? definition.effects.length > 1 ? 'Forged Die' : SPECIAL_DICE[definition.effects[0].type].name : 'Normal Die'}</Title></div>
              <Button size="compact-xs" variant="subtle" color="red" disabled={loadout.length === 1}
                data-testid={`remove-tester-die-${slot}`} onClick={() => removeDie(definition.editorId)}>REMOVE</Button>
            </Group>
            <div className="dice-tester-preview">
              <RiveDieVisual die={die} runtime={runtime} preview label={`Preview D${slot + 1}`} />
            </div>
            <Stack gap="xs" className="dice-tester-effects">
              {definition.effects.length === 0 && <Text size="sm" c="dimmed">Normal die · no effects</Text>}
              {definition.effects.map(effect => <div className="dice-tester-effect-row" key={effect.type}>
                <span className="dice-tester-effect-name" style={{ '--effect-color': SPECIAL_DICE[effect.type].color } as React.CSSProperties}>
                  {SPECIAL_DICE[effect.type].name}
                </span>
                <NumberInput value={effect.level} min={1} max={effectMaximumLevel(effect.type) ?? undefined}
                  allowDecimal={false} allowNegative={false}
                  aria-label={`${SPECIAL_DICE[effect.type].name} level for D${slot + 1}`}
                  data-testid={`effect-level-${slot}-${effect.type}`}
                  onChange={value => updateDie(definition.editorId, current => ({ ...current,
                    effects: current.effects.map(item => item.type === effect.type
                      ? { ...item, level: Math.min(effectMaximumLevel(item.type) ?? Number.MAX_SAFE_INTEGER,
                        Math.max(1, Math.floor(Number(value) || 1))) } : item) }))} />
                <Button size="compact-xs" variant="subtle" color="gray" aria-label={`Remove ${SPECIAL_DICE[effect.type].name} from D${slot + 1}`}
                  onClick={() => updateDie(definition.editorId, current => ({ ...current,
                    effects: current.effects.filter(item => item.type !== effect.type) }))}>×</Button>
              </div>)}
              <Group gap="xs" wrap="nowrap">
                <Select aria-label={`Effect to add to D${slot + 1}`} value={available.length ? chosen : null}
                  data-testid={`effect-select-${slot}`} allowDeselect={false} disabled={!available.length}
                  data={available.map(type => ({ value: type, label: SPECIAL_DICE[type].name }))}
                  onChange={value => value && setEffectChoice(current => ({ ...current,
                    [definition.editorId]: value as SpecialDieType }))} />
                <Button size="compact-sm" variant="light" onClick={() => addEffect(definition)} disabled={!available.length}
                  data-testid={`add-effect-${slot}`}>ADD EFFECT</Button>
              </Group>
            </Stack>
          </Paper>;
        })}
      </section>
    </Container>
  </Wrapper>;
}

export default function DiceAnimationTester({ startingDice = initialLoadout, fixture }: { startingDice?: () => DiceTesterDie[]; fixture?: {comparison?: boolean; round: Resolution; selection: Selection; seed: string} }) {
  const file = useSharedRiveDiceFile();
  const [loadout, setLoadout] = useState(startingDice);
  const [activeLoadout, setActiveLoadout] = useState<DiceTesterDie[]>(() => cloneLoadout(startingDice()));
  const [seed, setSeed] = useState(fixture?.seed ?? 'dice-animation-tester');
  const [activeSeed, setActiveSeed] = useState(seed);
  const [view, setView] = useState<'editor' | 'round'>(fixture ? 'round' : 'editor');
  const [speed, setSpeed] = useState<PlaybackSpeed>('sequenced');
  const [selection, setSelection] = useState<Selection>(fixture?.selection ?? emptySelection);
  const [actionTarget, setActionTarget] = useState<HTMLDivElement | null>(null);
  const [faceDetails, setFaceDetails] = useState<FaceDetailsTarget | null>(null);
  const decisionTimer = useRef(new DecisionTimer()).current;
  const game = useDiceTesterGame(speed, view === 'round', fixture?.round);
  const board = game.board;
  const [wallet] = useState(() => new CurrencyTransferController(board?.gold ?? 0, board?.temper ?? 0));
  useLayoutEffect(() => {
    if (!fixture?.comparison || !board) return;
    if (game.event && !game.reducedMotion) wallet.presentScoringFrame(game.event, '');
    else wallet.cancelAndSnap(board.gold, board.temper);
  }, [fixture, game.event, game.reducedMotion, board]);
  useLayoutEffect(() => () => wallet.cancelAndSnap(0, 0), [wallet]);
  const [flame, showFlame] = useState<FlameDetailsTarget|null>(null);
  const [menu, showMenu] = useState(false);
  const riveContract = useMemo(() => {
    if (file.status !== 'success' || !file.riveFile) return null;
    return inspectRiveDiceContract(file.riveFile);
  }, [file.riveFile, file.status]);
  const activePoses = useMemo(() => board ? riveActivePoses(board, selection) : {}, [board, selection]);

  function startRound(nextLoadout = loadout, nextSeed = seed.trim() || 'dice-animation-tester') {
    const snapshot = cloneLoadout(nextLoadout);
    setActiveLoadout(snapshot);
    setActiveSeed(nextSeed);
    setSelection(emptySelection());
    setFaceDetails(null);
    game.start(snapshot, nextSeed);
    setView('round');
  }
  function submit(action: Action) {
    if (!game.submit(action)) return;
    if (!['INVOKE_CHAMELEON', 'FEED_FURNACE', 'DEPLOY_TANK'].includes(action.type)) setSelection(emptySelection());
  }

  return <RiveDiceProvider riveFile={file.riveFile} status={file.status} activePoses={activePoses}
    expandedTray={view === 'round'}>
    {riveContract && (!riveContract.viewModelName || riveContract.missing.length > 0 || riveContract.mismatched.length > 0)
      && <div className="dice-tester-rive-warning" role="status"
      data-testid="rive-contract-warning">
      <strong>Rive binding contract mismatch.</strong> Expected {RIVE_DIE_VIEW_MODEL}.
      {!riveContract.viewModelName && ' The view model is missing.'}
      {riveContract.missing.length > 0 && ` Missing: ${riveContract.missing.join(', ')}.`}
      {riveContract.mismatched.length > 0 && ` Type mismatches: ${riveContract.mismatched
        .map(item => `${item.name} (${item.actual}, expected ${item.expected})`).join(', ')}.`}
    </div>}
    {view === 'editor' ? <RosterEditor loadout={loadout} setLoadout={setLoadout} seed={seed} setSeed={setSeed}
      start={() => startRound()} fileStatus={file.status} />
      : board ? <RunActionRowContext.Provider value={actionTarget}>
        <div className="dice-tester-round-shell" data-testid="dice-animation-test-round">
          <Container size={1180} px={{ base: 6, sm: 'sm' }} py={8}
            className={`app-container screen-theme ${fixture?.comparison ? 'rive-dice-game' : 'dice-tester-game'}${board.phase === 'round' ? ' active-gameplay' : ''}`}
            data-playback-speed={game.playbackSpeed}>
            <RoundScoreTransfer board={board} event={game.event} speed={game.playbackSpeed} animatedDice reducedMotion={game.reducedMotion}
              skipping={game.skipping} finishOutcome={game.finishOutcome}>
            {fixture?.comparison && game.state ? <>
              <CurrencyTransferProvider controller={wallet}><CurrencyTransferLayer/><GameplayHeader board={board} event={game.event} seed={fixture.seed} openMenu={()=>showMenu(!menu)} openFlameDetails={showFlame}
                inventory={<ItemInventory board={board} state={game.state} busy={game.busy} submit={game.submit}/>}
                progress={board.phase==='round' && <RoundGoalBar score={board.score} target={board.target}/>}/>
              </CurrencyTransferProvider>{menu && <Button onClick={()=>location.reload()}>Restart comparison</Button>}
              <FlameDetailsModal target={flame} board={board} actionsEnabled={false} busy={game.busy} onClose={()=>showFlame(null)} submit={game.submit}/>
            </> : fixture ? <Group justify="space-between">
              <Text size="xs" fw={800}>HAND PREVIEW</Text>
              <Button size="compact-sm" variant="subtle" onClick={() => location.reload()}>Restart</Button>
            </Group> : <header className="dice-tester-round-header">
              <div><Text className="dice-tester-kicker">DICE ANIMATION TESTER</Text>
                <Text size="sm" c="dimmed">Seed: {activeSeed} · isolated session</Text></div>
              <Group gap="xs">
                <SegmentedControl size="xs" aria-label="Tester playback speed" value={speed}
                  onChange={value => setSpeed(value as PlaybackSpeed)}
                  data={PLAYBACK_SPEED_OPTIONS} />
                <Button size="compact-sm" variant="default" data-testid="restart-test-round"
                  onClick={() => startRound(activeLoadout, activeSeed)} disabled={game.busy}>RESTART ROUND</Button>
                <Button size="compact-sm" variant="light" data-testid="edit-test-loadout"
                  onClick={() => { setFaceDetails(null); setView('editor'); }}>EDIT LOADOUT</Button>
                <Button size="compact-sm" variant="subtle" color="gray" onClick={() => window.location.assign('/')}>EXIT TESTER</Button>
              </Group>
            </header>}
            {!fixture?.comparison && board.phase === 'round' && <RoundGoalBar score={board.score} target={board.target} />}
            <main className="main-content">
              {board.phase === 'round' ? <RoundScreen board={board} event={game.event} busy={game.busy} inputBlocked={game.busy}
                animatedDice
                selection={selection} setSelection={setSelection} submit={submit} skip={game.skip}
                diceDisplay="pips" decisionTimer={decisionTimer} />
                : <Paper withBorder p="xl" ta="center"><Title order={2}>Test round complete</Title>
                  <Group justify="center" mt="md"><Button onClick={() => startRound(activeLoadout, activeSeed)}>RESTART ROUND</Button>
                    <Button variant="default" onClick={() => setView('editor')}>EDIT LOADOUT</Button></Group></Paper>}
            </main>
            <DiceDock board={board} event={game.event?.scoreAward?.roll ?? game.event} busy={game.busy} actionsEnabled={!game.busy} animated
              animateCharge={game.playbackSpeed === 'sequenced' && !game.reducedMotion && !game.skipping}
              cinematic={false} display="pips" selection={selection} setSelection={setSelection}
              selectedFlameOffer={null} submit={submit} openFaceDetails={setFaceDetails} openFlameDetails={() => undefined} />
            <RunActionRow setTarget={setActionTarget} />
            <FaceDetailsModal board={board} target={faceDetails} diceDisplay="pips" busy={game.busy} animatedDice
              actionsEnabled={!game.busy} onClose={() => setFaceDetails(null)} submit={submit} />
            </RoundScoreTransfer>
          </Container>
        </div>
      </RunActionRowContext.Provider> : null}
  </RiveDiceProvider>;
}
