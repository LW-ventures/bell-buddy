import { useEffect, useState, type CSSProperties } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CalendarBlank, ChartBar } from '@phosphor-icons/react';
import TorsoIcon from './TorsoIcon';

const tabs = [
  { to: '/', label: 'Körper', Icon: TorsoIcon },
  { to: '/plan', label: 'Plan', Icon: CalendarBlank },
  { to: '/progress', label: 'Fortschritt', Icon: ChartBar },
];

// Every screen builds its own bar, so the marker's last place is remembered here
let place = -1;

export default function Tabs() {
  // Screens outside the three tabs, like the settings, have no marker
  const found = tabs.findIndex((t) => t.to === useLocation().pathname), here = Math.max(0, found);
  const [at, setAt] = useState(place < 0 ? here : place);
  useEffect(() => {
    place = here;
    // One frame at the old place, then it travels
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setAt(here)));
    return () => cancelAnimationFrame(frame);
  }, [here]);
  return (
    <nav className="glass tabs" aria-label="Bereiche">
      {found >= 0 && <i className="marker" style={{ '--at': at } as CSSProperties} aria-hidden="true" />}
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end>
          {({ isActive }) => (<><Icon weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />{label}</>)}
        </NavLink>
      ))}
    </nav>
  );
}
