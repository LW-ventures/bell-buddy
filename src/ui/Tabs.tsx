import { NavLink } from 'react-router-dom';
import { CalendarBlank, ChartBar, PersonSimple } from '@phosphor-icons/react';

const tabs = [
  { to: '/', label: 'Körper', Icon: PersonSimple },
  { to: '/plan', label: 'Plan', Icon: CalendarBlank },
  { to: '/progress', label: 'Fortschritt', Icon: ChartBar },
];

export default function Tabs() {
  return (
    <nav className="glass tabs" aria-label="Bereiche">
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end>
          {({ isActive }) => (<><Icon weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />{label}</>)}
        </NavLink>
      ))}
    </nav>
  );
}
