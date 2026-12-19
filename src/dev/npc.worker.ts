import { planNpc, type ControllerConfig } from '../game/npcController';
import type { NpcObservation } from '../game/npcObservation';
// One worker belongs to one lab battle. Accepted commands advance its sequence.
let cached: { request: string; decision: ReturnType<typeof planNpc>; ms: number } | undefined;
self.onmessage = ({
  data,
}: {
  data: { request: string; observation: NpcObservation; config: ControllerConfig };
}) => {
  try {
    if (cached?.request !== data.request) {
      const start = performance.now(),
        decision = planNpc(data.observation, data.config);
      cached = { request: data.request, decision, ms: performance.now() - start };
    }
    self.postMessage(cached);
  } catch (e) {
    self.postMessage({ request: data.request, error: String(e) });
  }
};
