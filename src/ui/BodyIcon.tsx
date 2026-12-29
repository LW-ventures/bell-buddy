/** A figure showing its biceps, in the line width of the Phosphor icons next to it. */
export default function BodyIcon({ weight }: { weight: 'fill' | 'regular'; 'aria-hidden': 'true' }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 256 256" aria-hidden="true" fill={weight === 'fill' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="128" cy="44" r={weight === 'fill' ? 20 : 23} />
      {/* One outline: left fist, elbow, waist, right elbow, right fist, shoulders */}
      <path d="M46 40c-13 0-22 9-22 21l6 61c2 15 12 23 26 25l26 5 18 72h56l18-72 26-5c14-2 24-10 26-25l6-61c0-12-9-21-22-21s-21 9-19 21l4 33c-14-6-28-1-38 10H99c-10-11-24-16-38-10l4-33c2-12-6-21-19-21Z" />
    </svg>
  );
}
