import { useEffect, useState, type CSSProperties } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CalendarBlank, ChartBar } from '@phosphor-icons/react';
import BodyIcon from './BodyIcon';

const tabs = [
  { to: '/', label: 'Körper', Icon: BodyIcon, tour: 'tab-home' },
  { to: '/plan', label: 'Plan', Icon: CalendarBlank, tour: 'tab-plan' },
  { to: '/progress', label: 'Fortschritt', Icon: ChartBar, tour: 'tab-progress' },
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
      {tabs.map(({ to, label, Icon, tour }) => (
        <NavLink key={to} to={to} data-tour={tour} end>
          {({ isActive }) => (<><Icon weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />{label}</>)}
        </NavLink>
      ))}
    </nav>
  );
}
