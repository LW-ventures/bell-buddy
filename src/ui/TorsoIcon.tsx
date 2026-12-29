/** Head, broad shoulders and narrow waist. Drawn here because the icon set only has stick figures. */
export default function TorsoIcon({ weight }: { weight: 'fill' | 'regular'; 'aria-hidden': 'true' }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 256 256" aria-hidden="true" fill={weight === 'fill' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="128" cy="44" r="24" />
      {/* V-shaped trunk, then the arms hanging clear of it */}
      <path d="M84 94h88l-20 68 4 66h-56l4-66Z" />
      <path d="M62 102c-20 12-24 44-26 84M194 102c20 12 24 44 26 84" fill="none" strokeWidth="24" />
    </svg>
  );
}
