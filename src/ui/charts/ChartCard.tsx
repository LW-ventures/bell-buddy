import { useState, type ReactNode } from 'react';

/** A card around a chart, with the same numbers as a table on request. */
export default function ChartCard({ title, aside, table, children }: { title: string; aside?: ReactNode; table?: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="glass card">
      <div className="row"><div><h2>{title}</h2></div>{aside}</div>
      {asTable ? <div className="table">{table}</div> : children}
      {table && <button className="link" onClick={() => setAsTable(!asTable)}>{asTable ? 'Als Diagramm' : 'Als Tabelle'}</button>}
    </section>
  );
}
