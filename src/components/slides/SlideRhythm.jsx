import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, Tooltip, Cell } from 'recharts';
import { useTheme } from '../../lib/ThemeContext';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SlideRhythm({ data }) {
  const { activeTheme } = useTheme();
  const [hoveredCell, setHoveredCell] = useState(null);
  const s = data.stats || {};
  const weekdayData = s.weekdayData || [];
  const monthData = s.monthData || [];
  const hourlyData = data.hourlyData || [];

  const weeks = useMemo(() => {
    const days = data.calendar || [];
    const cols = [];
    for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7));
    return cols.slice(Math.max(0, cols.length - 53));
  }, [data.calendar]);

  const maxCount = Math.max(1, s.maxDaily || 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        05 // rhythm & heatmap
      </p>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Peak Day: <span style={{ color: 'var(--main-color)' }}>{s.mostActiveDay}</span>
      </h2>

      {/* Retro 52-week Heatmap with Custom Theme-Matched Tooltip */}
      <div className="relative retro-panel rounded-xl p-4 pt-9 w-full overflow-x-auto custom-scrollbar">
        {/* Top-centered retro readout tooltip */}
        <div
          className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-md border text-[10px] sm:text-[11px] font-mono whitespace-nowrap pointer-events-none transition-opacity duration-150 flex items-center gap-2"
          style={{
            backgroundColor: 'var(--bg-color)',
            borderColor: hoveredCell ? 'var(--main-color)' : 'var(--border-color)',
            opacity: hoveredCell ? 1 : 0.6,
          }}
        >
          {hoveredCell ? (
            <>
              <span className="font-bold" style={{ color: 'var(--main-color)' }}>
                {hoveredCell.count} {hoveredCell.count === 1 ? 'commit' : 'commits'}
              </span>
              <span style={{ color: 'var(--sub-color)' }}>·</span>
              <span style={{ color: 'var(--text-color)' }}>
                {WEEKDAYS[hoveredCell.weekday]} {hoveredCell.date}
              </span>
            </>
          ) : (
            <span style={{ color: 'var(--sub-color)' }}>hover any square to inspect date &amp; commits</span>
          )}
        </div>

        <div
          className="inline-flex gap-[3px] min-w-max mx-auto"
          onMouseLeave={() => setHoveredCell(null)}
        >
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-[3px]">
              {week.map((day) => {
                const ratio = day.count / maxCount;
                let opacity = 0.08;
                if (day.count > 0) opacity = 0.28 + Math.pow(ratio, 0.7) * 0.72;
                const isHover = hoveredCell?.date === day.date;
                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredCell(day)}
                    className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] cursor-pointer transition-transform duration-100"
                    style={{
                      backgroundColor: day.count > 0 ? 'var(--main-color)' : 'var(--sub-color)',
                      opacity: isHover ? 1 : opacity,
                      transform: isHover ? 'scale(1.35)' : 'scale(1)',
                      outline: isHover ? '1.5px solid var(--caret-color)' : 'none',
                      zIndex: isHover ? 10 : 1,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Weekday bars + quick stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
        <div className="retro-panel rounded-xl p-4 sm:col-span-2">
          <div className="text-[10px] uppercase tracking-widest text-left mb-2" style={{ color: 'var(--sub-color)' }}>
            commits by weekday
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayData}>
                <XAxis
                  dataKey="day"
                  stroke={activeTheme.sub}
                  tick={{ fill: activeTheme.text, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(128,128,128,0.1)' }}
                  contentStyle={{
                    backgroundColor: activeTheme.bg,
                    border: `1px solid ${activeTheme.main}`,
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: activeTheme.text,
                  }}
                />
                <Bar dataKey="commits" radius={[4, 4, 0, 0]}>
                  {weekdayData.map((entry) => (
                    <Cell
                      key={entry.day}
                      fill={entry.day === s.mostActiveDay ? activeTheme.main : activeTheme.sub}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="retro-panel rounded-xl p-4 flex flex-col justify-center gap-3 text-left">
          <div>
            <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>busiest month</div>
            <div className="text-xl font-bold" style={{ color: 'var(--main-color)' }}>{s.busiestMonth}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>single-day record</div>
            <div className="text-xl font-bold" style={{ color: 'var(--text-color)' }}>{s.maxDaily} commits</div>
          </div>
          <div>
            <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>weekend share</div>
            <div className="text-xl font-bold" style={{ color: 'var(--caret-color)' }}>{s.weekendPct}%</div>
          </div>
        </div>
      </div>

      {/* Monthly Momentum Area Chart */}
      {monthData.length > 0 && (
        <div className="retro-panel rounded-xl p-4 w-full">
          <div className="text-[10px] uppercase tracking-widest text-left mb-2" style={{ color: 'var(--sub-color)' }}>
            monthly momentum wave
          </div>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthData} margin={{ top: 6, right: 8, left: 8, bottom: 0 }}>
                <XAxis
                  dataKey="month"
                  stroke={activeTheme.sub}
                  tick={{ fill: activeTheme.sub, fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: activeTheme.bg,
                    border: `1px solid ${activeTheme.main}`,
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: activeTheme.text,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="commits"
                  stroke={activeTheme.main}
                  strokeWidth={2}
                  fill={activeTheme.main}
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Hourly Pulse / Chronotype Chart */}
      {hourlyData.some((h) => h.count > 0) && (
        <div className="retro-panel rounded-xl p-4 w-full">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-widest mb-2">
            <span style={{ color: 'var(--sub-color)' }}>time-of-day pulse</span>
            <span style={{ color: 'var(--main-color)' }}>
              {data.chronotype} · peak {String(data.peakHour ?? 0).padStart(2, '0')}:00
            </span>
          </div>
          <div className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <XAxis
                  dataKey="hour"
                  interval={3}
                  stroke={activeTheme.sub}
                  tick={{ fill: activeTheme.sub, fontSize: 9, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(128,128,128,0.1)' }}
                  contentStyle={{
                    backgroundColor: activeTheme.bg,
                    border: `1px solid ${activeTheme.main}`,
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: activeTheme.text,
                  }}
                />
                <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                  {hourlyData.map((entry, idx) => (
                    <Cell
                      key={entry.hour}
                      fill={idx === data.peakHour ? activeTheme.caret : activeTheme.main}
                      fillOpacity={idx === data.peakHour ? 1 : 0.6}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </motion.div>
  );
}
