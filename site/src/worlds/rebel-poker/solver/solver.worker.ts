import { solveDecision } from './search';
import type { SolverRequest, SolverResponse } from './types';

self.onmessage = (event: MessageEvent<SolverRequest>) => {
  const req = event.data;
  try {
    const response: SolverResponse = solveDecision(req);
    self.postMessage({ ok: true, response });
  } catch (err) {
    self.postMessage({
      ok: false,
      handId: req.handId,
      revision: req.revision,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
