import type { ManualClock } from "@/infra/worker/manual-clock";
import type { PipelineWorkerPool } from "@/infra/worker/pipeline-worker-pool";
import type { HttpRequest, HttpResponse, HttpRoute } from "@/infra/http/types";

// Test-only routes that satisfy the F07 contract's deterministic-clock and
// worker-tick control surface (Configuration prerequisites). They are only
// registered when PIPELINE_TEST_ENDPOINTS=1 and the manual clock is wired.
export type PipelineTestRouteDeps = {
  clock: ManualClock;
  pool: PipelineWorkerPool;
};

export const buildPipelineTestRoutes = (deps: PipelineTestRouteDeps): HttpRoute[] => [
  {
    method: "POST",
    path: "/api/_test/pipeline/advance-clock",
    handler: { handle: (req: HttpRequest) => Promise.resolve(handleAdvanceClock(deps, req)) },
  },
  {
    method: "POST",
    path: "/api/_test/pipeline/tick",
    handler: { handle: () => handleTick(deps) },
  },
];

function handleAdvanceClock(
  deps: PipelineTestRouteDeps,
  req: HttpRequest,
): HttpResponse {
  const body = parseAdvanceBody(req.body);
  if (body === null) {
    return {
      status: 400,
      body: {
        code: "invalid_request",
        message: "expected JSON body { ms: number > 0 }",
      },
    };
  }
  deps.clock.advance(body.ms);
  return {
    status: 200,
    body: { now: deps.clock.now().toISOString() },
  };
}

async function handleTick(deps: PipelineTestRouteDeps): Promise<HttpResponse> {
  const ran = await deps.pool.tickAll();
  return { status: 200, body: { ran } };
}

type AdvanceBody = { ms: number };

function parseAdvanceBody(value: unknown): AdvanceBody | null {
  if (typeof value !== "object" || value === null) return null;
  const ms = (value as { ms?: unknown }).ms;
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return null;
  return { ms };
}
