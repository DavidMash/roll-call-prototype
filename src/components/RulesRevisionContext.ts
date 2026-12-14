import { createContext, useContext } from 'react';
import type { RulesRevision } from '../game/rulesRevision';

export const RulesRevisionContext = createContext<RulesRevision>(2);
export const useRulesRevision = () => useContext(RulesRevisionContext);
