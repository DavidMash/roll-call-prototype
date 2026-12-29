export * from '../../components/infernoPalette';
import {resolve} from '../../components/infernoPalette';
// Only an already resolved, resumable normal slot may supply this hint.
export const homeHue = (slot: string, count: string) =>
  ['guest', 'authenticated', 'restored', 'offline-owned', 'daily+free', 'scenario+free'].includes(slot)
    ? resolve(count)
    : 'orange';
