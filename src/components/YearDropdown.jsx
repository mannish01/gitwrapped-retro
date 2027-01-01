import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';

export default function YearDropdown({ years = [], selectedYear, onSelect }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const isSelectedHere = selectedYear && years.includes(selectedYear);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="px-2.5 py-0.5 rounded border inline-flex items-center gap-1 cursor-pointer tabular-nums transition-colors"
        style={{
          backgroundColor: isSelectedHere
            ? 'var(--main-color)'
            : open
              ? 'var(--sub-alt-color)'
              : 'transparent',
          borderColor: isSelectedHere || open ? 'var(--main-color)' : 'var(--border-color)',
          color: isSelectedHere ? 'var(--bg-color)' : open ? 'var(--main-color)' : 'var(--sub-color)',
        }}
      >
        <span>{isSelectedHere ? selectedYear : 'older'}</span>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-1.5 z-50 rounded-xl border p-1.5 min-w-[148px] shadow-xl backdrop-blur-md"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--sub-alt-color) 96%, transparent)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div
              className={`grid gap-0.5 ${years.length > 6 ? 'grid-cols-2 min-w-[168px]' : 'grid-cols-1'}`}
            >
              {years.map((yr) => {
                const active = selectedYear === yr;
                return (
                  <button
                    key={yr}
                    role="option"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      onSelect(yr);
                      setOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-[11px] font-mono tabular-nums flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'color-mix(in srgb, var(--main-color) 18%, transparent)'
                        : 'transparent',
                      color: active ? 'var(--main-color)' : 'var(--text-color)',
                    }}
                    onMouseEnter={(e) => {
                      if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-color)';
                    }}
                    onMouseLeave={(e) => {
                      if (!active) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <span className={active ? 'font-bold' : ''}>{yr}</span>
                    {active && <Check className="w-3 h-3 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
