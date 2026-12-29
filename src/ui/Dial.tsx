import { useEffect, useLayoutEffect, useRef } from 'react';
import { createDial, type DialOptions } from './dial-engine';

/** Swipeable number. A new `key` builds it again, which a rolling dial on the iPhone needs to take a new position. */
export default function Dial({ size, ...options }: DialOptions & { size?: 'small' | 'wide' }) {
  const host = useRef<HTMLDivElement>(null), dial = useRef<ReturnType<typeof createDial> | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const shape = `${options.values[0]}:${options.values[options.values.length - 1]}:${options.values.length}`;

  useLayoutEffect(() => {
    dial.current = createDial(host.current!, { ...latest.current, onChange: (v) => latest.current.onChange?.(v) });
    return () => dial.current?.destroy();
  }, [shape]);
  // A value changed from outside (restored backup, other profile)
  useEffect(() => dial.current?.set(options.value), [options.value]);

  return <div ref={host} className={size ? `dial ${size}` : 'dial'} />;
}
