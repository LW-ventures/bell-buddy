import { useMemo } from 'react';
import { useStore } from '../store/useStore';
import type { Ctx } from '../logic/schedule';

/** What the schedule needs, from the store. Only for screens behind the setup. */
export function useCtx(): Ctx {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions);
  const moves = useStore((s) => s.moves), trips = useStore((s) => s.trips);
  return useMemo(() => ({ profile, sessions, moves, trips }), [profile, sessions, moves, trips]);
}
