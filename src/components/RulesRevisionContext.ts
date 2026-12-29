import { createContext, useContext } from 'react';
import type { RulesRevision } from '../game/rulesRevision';

export const InterestStartContext = createContext(5);
export const useInterestStart = () => useContext(InterestStartContext);
export const RulesRevisionContext = createContext<RulesRevision>(2);
export const useRulesRevision = () => useContext(RulesRevisionContext);
