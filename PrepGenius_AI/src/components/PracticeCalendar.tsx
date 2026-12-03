import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { localDateKey } from '../services/accountTypes';
import { MONTH_NAMES } from '../services/format';

interface PracticeCalendarProps {
  /** day (YYYY-MM-DD) -> number of practice interviews that day. Comes from stored records, never hard-coded. */
  counts: Record<string, number>;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const keyOf = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const PracticeCalendar: React.FC<PracticeCalendarProps> = ({ counts }) => {
  const today = new Date();
  const todayKey = localDateKey(today);
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<string | null>(null);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const practicedThisMonth = Array.from({ length: daysInMonth }, (_, i) => counts[keyOf(year, month, i + 1)] ?? 0).filter(
    (n) => n > 0
  ).length;

  const go = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelected(null);
  };

  const selectedCount = selected ? counts[selected] ?? 0 : 0;
  const selectedLabel = selected
    ? `${MONTH_NAMES[Number(selected.slice(5, 7)) - 1]} ${Number(selected.slice(8, 10))}`
    : '';

  return (
    <div className="hud-panel p-5 rounded-2xl border border-white/10 font-mono space-y-4" aria-label="Practice calendar">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
          <CalendarDays className="w-4 h-4 text-[#CCFF00]" />
          <span>Practice Calendar</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => go(-1)}
            aria-label="Previous month"
            className="p-1.5 rounded-lg bg-dark-950 border border-white/10 hover:border-[#CCFF00]/50 text-slate-300 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setYear(today.getFullYear());
              setMonth(today.getMonth());
              setSelected(null);
            }}
            className="px-2 py-1 rounded-lg bg-dark-950 border border-white/10 hover:border-[#CCFF00]/50 text-[10px] text-slate-300 cursor-pointer"
          >
            Today
          </button>
          <button
            onClick={() => go(1)}
            aria-label="Next month"
            className="p-1.5 rounded-lg bg-dark-950 border border-white/10 hover:border-[#CCFF00]/50 text-slate-300 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="text-center text-sm font-bold text-white">
        {MONTH_NAMES[month]} {year}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-[10px] text-slate-500 font-bold py-1">
            {w}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`b${i}`} />;
          const key = keyOf(year, month, day);
          const n = counts[key] ?? 0;
          const isToday = key === todayKey;
          const isSelected = key === selected;
          return (
            <button
              key={key}
              onClick={() => setSelected(isSelected ? null : key)}
              aria-label={`${MONTH_NAMES[month]} ${day}${n ? `, ${n} practice interview${n > 1 ? 's' : ''}` : ''}`}
              className={`relative aspect-square rounded-lg text-xs flex items-center justify-center transition-all cursor-pointer border ${
                n > 0
                  ? 'bg-[#CCFF00]/20 border-[#CCFF00]/60 text-[#CCFF00] font-black'
                  : 'bg-dark-950 border-white/5 text-slate-400 hover:border-white/20'
              } ${isToday ? 'ring-1 ring-cyan-400' : ''} ${isSelected ? 'outline outline-2 outline-white/70' : ''}`}
            >
              {day}
              {n > 1 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#CCFF00] text-black text-[9px] font-black flex items-center justify-center">
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#CCFF00]/20 border border-[#CCFF00]/60 inline-block" /> practiced
          <span className="w-3 h-3 rounded ring-1 ring-cyan-400 inline-block ml-2" /> today
        </span>
        <span>
          {practicedThisMonth} practice day{practicedThisMonth === 1 ? '' : 's'} this month
        </span>
      </div>

      {selected && (
        <div className="p-3 rounded-xl bg-dark-950 border border-white/10 text-xs text-slate-200">
          <strong className="text-white">{selectedLabel}</strong>
          <span className="text-slate-400"> — </span>
          {selectedCount > 0 ? (
            <span className="text-[#CCFF00]">
              {selectedCount} practice interview{selectedCount > 1 ? 's' : ''}
            </span>
          ) : (
            <span className="text-slate-400">no practice</span>
          )}
        </div>
      )}
    </div>
  );
};
