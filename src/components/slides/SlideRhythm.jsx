import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, Tooltip, Cell } from 'recharts';
import { useTheme } from '../../lib/ThemeContext';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SlideRhythm({ data }) {
  const { activeTheme } = useTheme();
  const [hoveredCell, setHoveredCell] = useState(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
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
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Peak Day: <span style={{ color: 'var(--main-color)' }}>{s.mostActiveDay}</span>
      </h2>

      {/* Retro 52-week Heatmap with Pointer-Following Custom Tooltip */}
      <div
        data-no-swipe="true"
        className="relative retro-panel rounded-xl p-4 w-full overflow-x-auto custom-scrollbar"
      >
        <div
          className="inline-flex gap-[3px] min-w-max mx-auto"
          onMouseMove={(e) => setPointer({ x: e.clientX, y: e.clientY })}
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
                    onMouseEnter={(e) => {
                      setPointer({ x: e.clientX, y: e.clientY });
                      setHoveredCell(day);
                    }}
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

        {/* Intensity Legend */}
        <div className="flex items-center justify-end gap-1.5 mt-3 text-[10px]" style={{ color: 'var(--sub-color)' }}>
          <span>less</span>
          {[0.08, 0.35, 0.55, 0.78, 1].map((op, i) => (
            <span
              key={i}
              className="w-2.5 h-2.5 rounded-[2px] inline-block"
              style={{ backgroundColor: i === 0 ? 'var(--sub-color)' : 'var(--main-color)', opacity: op }}
            />
          ))}
          <span>more</span>
        </div>
      </div>

      {/* Viewport-Clamped Pointer Tooltip via Portal (never clipped or offset by transforms) */}
      {hoveredCell &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed z-[999] px-2.5 py-1.5 rounded-lg border text-[11px] font-mono whitespace-nowrap pointer-events-none shadow-xl"
            style={{
              left: `${Math.min(
                window.innerWidth - 190,
                Math.max(12, pointer.x > window.innerWidth - 210 ? pointer.x - 185 : pointer.x + 14)
              )}px`,
              top: `${Math.max(12, pointer.y < 60 ? pointer.y + 18 : pointer.y - 44)}px`,
              backgroundColor: 'var(--bg-color)',
              borderColor: 'var(--main-color)',
              color: 'var(--text-color)',
            }}
          >
            <span className="font-bold" style={{ color: 'var(--main-color)' }}>
              {hoveredCell.count} {hoveredCell.count === 1 ? 'commit' : 'commits'}
            </span>
            <span className="mx-1.5" style={{ color: 'var(--sub-color)' }}>·</span>
            <span>
              {WEEKDAYS[hoveredCell.weekday]} {hoveredCell.date}
            </span>
          </div>,
          document.body
        )}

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

        <div className="retro-panel rounded-2xl p-5 flex flex-col justify-center gap-4 text-left">
          <div className="pb-2 border-b" style={{ borderColor: 'color-mix(in srgb, var(--border-color) 50%, transparent)' }}>
            <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>busiest month</div>
            <div className="text-2xl font-extrabold mt-0.5" style={{ color: 'var(--main-color)' }}>{s.busiestMonth}</div>
          </div>
          <div className="pb-2 border-b" style={{ borderColor: 'color-mix(in srgb, var(--border-color) 50%, transparent)' }}>
            <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>single-day record</div>
            <div className="text-2xl font-extrabold mt-0.5" style={{ color: 'var(--text-color)' }}>{s.maxDaily} commits</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>weekend share</div>
            <div className="text-2xl font-extrabold mt-0.5" style={{ color: 'var(--caret-color)' }}>{s.weekendPct}%</div>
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
