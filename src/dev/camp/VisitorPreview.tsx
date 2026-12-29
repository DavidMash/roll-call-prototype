import { useMemo, useState, type ComponentProps } from 'react';
import { assignmentReview } from '../assignmentReview';
import { currentQuest } from '../../game/quests';
import { QuestEncounter } from '../../components/characters/QuestEncounter';
import { VisitorFilm } from './VisitorFilm';
import { visitors, type Visitor } from './visitor';

type Preview = Omit<ComponentProps<typeof VisitorFilm>, 'id' | 'line' | 'onNext'> & {
  visitor: Visitor | 'Sequence';
  stepIndex: number;
  details: boolean;
  sample: 'full' | 'partial' | 'fail';
};

// Only the inspector constructs a disposable example. The film knows no contracts.
export function VisitorPreview({ visitor, sample, details, stepIndex, ...props }: Preview) {
  const [step, setStep] = useState(stepIndex);
  const id = visitor === 'Sequence' ? visitors[step] : visitor;
  const state = useMemo(() => assignmentReview(id, 2, sample, 29), [id, sample]);
  const quest = currentQuest(state)!;
  const line =
    quest.terms.settlementDialogue?.join(' ') ??
    (sample === 'full' ? 'You kept your word.' : 'That isn’t what we agreed.');
  if (details)
    return <QuestEncounter state={state} quest={quest} round={state.round} busy submit={() => {}} />;
  return (
    <VisitorFilm
      {...props}
      original={new URLSearchParams(location.search).has('original')}
      seek={step === stepIndex ? props.seek : 0}
      key={id}
      id={id}
      line={line}
      onNext={visitor === 'Sequence' && step < visitors.length - 1 ? () => setStep(step + 1) : undefined}
    />
  );
}
