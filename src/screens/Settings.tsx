import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, CaretRight, DownloadSimple, Minus, Plus } from '@phosphor-icons/react';
import Screen from '../ui/Screen';
import CalendarSheet from '../ui/CalendarSheet';
import ImportBackup from '../ui/ImportBackup';
import { saveFile } from '../ui/files';
import { beep, unlockSound } from '../ui/device';
import { isInstalled, useInstall } from '../ui/install';
import { writeBackup } from '../logic/backup';
import { dayKey } from '../logic/dates';
import { useStore } from '../store/useStore';

function Pause({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="setting">
      <span>{label}</span>
      <button className="step small" onClick={() => onChange(Math.max(10, value - 5))} aria-label={`${label}: kürzer`}><Minus weight="bold" aria-hidden="true" /></button>
      <b aria-live="polite">{value} s</b>
      <button className="step small" onClick={() => onChange(Math.min(180, value + 5))} aria-label={`${label}: länger`}><Plus weight="bold" aria-hidden="true" /></button>
    </div>
  );
}

export default function Settings() {
  const profile = useStore((s) => s.profile)!, save = useStore((s) => s.saveProfile), reset = useStore((s) => s.reset);
  const navigate = useNavigate(), install = useInstall();
  const [calendar, setCalendar] = useState(false);
  const [sure, setSure] = useState(false);

  const backup = () => {
    const { profile, exercises, sessions, bodyweight, moves, trips } = useStore.getState(), now = new Date();
    void saveFile(`kettlebell-sicherung-${dayKey(now)}.json`, 'application/json', writeBackup({ profile: profile!, exercises, sessions, bodyweight, moves, trips }, now), true);
  };

  return (
    <Screen title="Einstellungen" action={<button className="glass round" onClick={() => navigate('/')} aria-label="Zurück"><ArrowLeft aria-hidden="true" /></button>}>
      <section className="glass card">
        <h2>Training</h2>
        <ul className="rows">
          <li><button onClick={() => navigate('/setup')}><span>Einrichtung ändern<small>Name, Figur, Gewichte, Geräte, Tage</small></span><CaretRight aria-hidden="true" /></button></li>
        </ul>
        <label className="setting">
          <span>Ton am Ende der Pause</span>
          <input type="checkbox" role="switch" className="switch" checked={profile.sound} onChange={(e) => { save({ ...profile, sound: e.target.checked }); if (e.target.checked) { unlockSound(); beep(); } }} />
        </label>
        <Pause label="Kurze Pause im Paar" value={profile.restShort} onChange={(restShort) => save({ ...profile, restShort })} />
        <Pause label="Lange Pause nach dem Paar" value={profile.restLong} onChange={(restLong) => save({ ...profile, restLong })} />
        <button className="soft wide" onClick={() => setCalendar(true)}><CalendarPlus aria-hidden="true" />Termine in den Kalender</button>
      </section>

      {!isInstalled() && (
        <section className="glass card">
          <h2>Als App aufs Handy</h2>
          <p><strong>iPhone:</strong> in Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.</p>
          <p><strong>Android:</strong> in Chrome im Menü „App installieren“ wählen.</p>
          <p className="note">Die installierte App kann einen eigenen Speicher haben, beim iPhone ist das so. Nimm deine Daten dann mit einer Sicherung mit. Nur im Browser kann das Gerät sie nach längerer Pause löschen.</p>
          {install && <button className="soft wide" onClick={install}>Jetzt installieren</button>}
        </section>
      )}

      <section className="glass card">
        <h2>Deine Daten</h2>
        <p>Alles bleibt auf diesem Gerät. Die App sendet nichts und hat kein Konto. Leg ab und zu eine Sicherung an.</p>
        <button className="soft wide" onClick={backup}><DownloadSimple aria-hidden="true" />Sicherung speichern</button>
        <ImportBackup className="soft wide" label="Sicherung einspielen" />
        <button className="plain" onClick={() => (sure ? reset() : setSure(true))} onBlur={() => setSure(false)}>
          {sure ? 'Wirklich alles löschen? Noch einmal tippen' : 'Alle Daten löschen'}
        </button>
      </section>

      {calendar && <CalendarSheet onClose={() => setCalendar(false)} />}
    </Screen>
  );
}
