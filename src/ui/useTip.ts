import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { tipFor, type Situation, type TipId } from '../logic/tour';

/**
 * The tip on screen right now. It counts as shown as soon as it appears, so leaving
 * the training or coming back never brings it twice. It stays until it is dismissed
 * or the training moves on.
 */
export function useTip(situation: Situation | null) {
  const open = useStore((s) => s.tips), dropTip = useStore((s) => s.dropTip), noTips = useStore((s) => s.noTips);
  const [held, setHeld] = useState<{ at: string; id: TipId } | null>(null);
  const at = situation ? `${situation.warmup}-${situation.sets}-${situation.resting}` : '';
  const id = !situation ? null : held?.at === at ? held.id : tipFor(situation, open);

  useEffect(() => {
    if (!id || (held?.at === at && held.id === id)) return;
    setHeld({ at, id });
    dropTip(id);
  }, [at, id, held, dropTip]);

  return { id, dismiss: () => setHeld(null), dismissAll: () => { noTips(); setHeld(null); } };
}
