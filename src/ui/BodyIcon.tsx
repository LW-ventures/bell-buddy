/** A bent arm showing its biceps, in the line width of the Phosphor icons next to it. */
export default function BodyIcon({ weight }: { weight: 'fill' | 'regular'; 'aria-hidden': 'true' }) {
  const fill = weight === 'fill', crease = 'M116 135c2 14 10 24 24 29';
  return (
    <svg width="1em" height="1em" viewBox="0 0 256 256" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round">
      {/* Filled, the crease of the elbow is cut out of the shape */}
      {fill && <mask id="biceps-crease"><path d="M0 0h256v256H0z" fill="#fff" stroke="none" /><path d={crease} fill="none" stroke="#000" /></mask>}
      <path mask={fill ? 'url(#biceps-crease)' : undefined} d="M72 20h46c13 0 22 9 22 21v15c0 12-9 21-21 21h-10l7 58c8-24 26-41 52-41 28 0 46 20 52 48l12 6v66c-28 14-60 22-98 22-68 0-114-16-114-64 0-34 18-62 30-96V42c0-13 9-22 22-22Z" />
      {!fill && <path d={crease} />}
    </svg>
  );
}
