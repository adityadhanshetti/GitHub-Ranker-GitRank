import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { shortDate } from '../lib/utils';

const tick = { fill: 'var(--muted)', fontSize: 11, fontFamily: 'var(--font-mono)' };
const Tip = ({ active, payload, label, fmtLabel = (l) => l, unit = 'pts' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg shadow-black/20">
      <p className="mb-1 font-mono text-muted">{fmtLabel(label)}</p>
      {payload.map((p) => <p key={p.dataKey} className="num text-fg"><span className="mr-2 inline-block size-2 rounded-full" style={{ background: p.color || p.stroke }} />{p.name ? `${p.name}: ` : ''}{Math.round(p.value).toLocaleString('en-US')} {unit}</p>)}
    </div>
  );
};

export function TrendChart({ data, height = 300 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={tick} tickLine={false} axisLine={false} minTickGap={32} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<Tip fmtLabel={shortDate} />} cursor={{ stroke: 'var(--line)' }} />
        <Area type="monotone" dataKey="points" stroke="var(--accent)" strokeWidth={2} fill="var(--accent)" fillOpacity={0.08} dot={false} activeDot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--card)' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function WeeklyBars({ data, height = 200 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="week" tickFormatter={shortDate} tick={tick} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<Tip fmtLabel={(l) => `Week of ${shortDate(l)}`} />} cursor={{ fill: 'var(--raised)' }} />
        <Bar dataKey="points" radius={[3, 3, 0, 0]} maxBarSize={22}>
          {data.map((_, i) => <Cell key={i} fill={i === data.length - 1 ? 'var(--accent)' : 'var(--fg2)'} fillOpacity={i === data.length - 1 ? 1 : 0.35} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// Two developers: the first is the accent, the second a neutral.
export function DuelChart({ data, names, dataKeys = ['a', 'b'], height = 260, reverse = false, unit = 'pts' }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={tick} tickLine={false} axisLine={false} minTickGap={32} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={44} reversed={reverse} allowDecimals={false} />
        <Tooltip content={<Tip fmtLabel={shortDate} unit={unit} />} cursor={{ stroke: 'var(--line)' }} />
        <Line type="monotone" dataKey={dataKeys[0]} name={names[0]} stroke="var(--accent)" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey={dataKeys[1]} name={names[1]} stroke="var(--fg2)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HistoryChart({ data, dataKey = 'score', height = 200, reverse = false, unit = 'pts' }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={tick} tickLine={false} axisLine={false} minTickGap={32} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={44} reversed={reverse} allowDecimals={false} domain={reverse ? [1, 'auto'] : ['auto', 'auto']} />
        <Tooltip content={<Tip fmtLabel={shortDate} unit={unit} />} cursor={{ stroke: 'var(--line)' }} />
        <Line type="monotone" dataKey={dataKey} stroke="var(--accent)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
