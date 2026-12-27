import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Search, Shuffle, Monitor, Volume2, VolumeX, Check, X, SlidersHorizontal } from 'lucide-react';
import { useTheme } from '../lib/ThemeContext';
import { applyThemeToDocument } from '../lib/themes';
import { playSwitch } from '../lib/sfx';

function luminance(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 10) / 10;
}

export default function ThemePicker({
  isOpen: controlledOpen,
  onClose: controlledClose,
  selectedId: controlledSelectedId,
  onSelect: controlledSelect,
  onPreview: controlledPreview,
  placeholder = 'search themes... (hover to preview)',
  footerText = 'hover to preview · click to lock',
  showToggles = true,
} = {}) {
  const ctx = useTheme();
  const themes = ctx.themes;
  const sfxEnabled = ctx.sfxEnabled;
  const crtEnabled = ctx.crtEnabled;
  const toggleCrt = ctx.toggleCrt;
  const toggleSfx = ctx.toggleSfx;
  const fontId = ctx.fontId;
  const selectFont = ctx.selectFont;

  const isScoped = controlledOpen !== undefined;
  const isPickerOpen = isScoped ? controlledOpen : ctx.isPickerOpen;
  const themeId = isScoped ? controlledSelectedId : ctx.themeId;
  const selectTheme = isScoped ? controlledSelect : ctx.selectTheme;
  const previewTheme = isScoped ? controlledPreview : ctx.previewTheme;
  const closePicker = isScoped ? controlledClose : ctx.closePicker;
  const randomTheme = () => {
    const others = themes.filter((t) => t.id !== themeId);
    const pick = others[Math.floor(Math.random() * others.length)] || themes[0];
    selectTheme(pick.id);
  };

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [showBuilder, setShowBuilder] = useState(false);
  const [customColors, setCustomColors] = useState(() => {
    try {
      const saved = localStorage.getItem('gw_custom_theme');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return { bg: '#111827', subAlt: '#1f2937', main: '#f59e0b', caret: '#38bdf8', text: '#f3f4f6' };
  });
  const inputRef = useRef(null);

  const applyCustomTheme = (next) => {
    setCustomColors(next);
    const themeObj = {
      id: 'custom',
      name: 'custom',
      mode: 'dark',
      bg: next.bg,
      subAlt: next.subAlt,
      main: next.main,
      caret: next.caret,
      sub: '#7b8794',
      text: next.text,
      error: '#ef4444',
      border: 'rgba(255,255,255,0.16)',
    };
    try {
      localStorage.setItem('gw_custom_theme', JSON.stringify(next));
    } catch {
      // ignore
    }
    if (!isScoped) applyThemeToDocument(themeObj);
  };

  useEffect(() => {
    if (isPickerOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isPickerOpen]);

  useEffect(() => {
    if (!isPickerOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePicker();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isPickerOpen, closePicker]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return themes.filter((t) => {
      if (filterMode !== 'all' && t.mode !== filterMode) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
    });
  }, [themes, query, filterMode]);

  return (
    <AnimatePresence>
      {isPickerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closePicker}
          className="fixed inset-0 z-[300] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(6px)' }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onMouseLeave={() => previewTheme?.(null)}
            className="w-full max-w-md rounded-xl overflow-hidden shadow-2xl font-mono"
            style={{
              backgroundColor: 'var(--bg-color)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-color)',
            }}
          >
            {/* Search bar */}
            <div
              className="flex items-center gap-3 px-4 py-3 border-b"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--sub-alt-color)' }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--sub-color)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="flex-1 bg-transparent outline-none text-sm"
                style={{ color: 'var(--text-color)' }}
              />
              <button
                onClick={closePicker}
                className="p-1 rounded cursor-pointer hover:opacity-80"
                style={{ color: 'var(--sub-color)' }}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filters + CRT + SFX + Random */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b text-[11px]"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center gap-1">
                {['all', 'dark', 'light'].map((m) => (
                  <button
                    key={m}
                    onClick={() => setFilterMode(m)}
                    className="px-2 py-0.5 rounded uppercase tracking-wider cursor-pointer"
                    style={{
                      backgroundColor: filterMode === m ? 'var(--main-color)' : 'transparent',
                      color: filterMode === m ? 'var(--bg-color)' : 'var(--sub-color)',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {showToggles && (
                  <>
                    <button
                      onClick={() => setShowBuilder((b) => !b)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer"
                      style={{
                        borderColor: showBuilder ? 'var(--main-color)' : 'var(--border-color)',
                        color: showBuilder ? 'var(--main-color)' : 'var(--sub-color)',
                      }}
                      title="Custom theme builder"
                    >
                      <SlidersHorizontal className="w-3 h-3" /> custom
                    </button>
                    <button
                      onClick={toggleCrt}
                      className="flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer"
                      style={{
                        borderColor: crtEnabled ? 'var(--main-color)' : 'var(--border-color)',
                        color: crtEnabled ? 'var(--main-color)' : 'var(--sub-color)',
                      }}
                    >
                      <Monitor className="w-3 h-3" /> crt
                    </button>
                    <button
                      onClick={toggleSfx}
                      className="flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer"
                      style={{
                        borderColor: sfxEnabled ? 'var(--main-color)' : 'var(--border-color)',
                        color: sfxEnabled ? 'var(--main-color)' : 'var(--sub-color)',
                      }}
                    >
                      {sfxEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />} sfx
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    randomTheme();
                    if (sfxEnabled) playSwitch();
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-color)' }}
                  title="Random theme"
                >
                  <Shuffle className="w-3 h-3" /> rnd
                </button>
              </div>
            </div>

            {/* Custom Theme Builder Drawer */}
            {showToggles && showBuilder && (
              <div
                className="px-4 py-3 border-b space-y-2.5"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--sub-alt-color)' }}
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                  <span style={{ color: 'var(--main-color)' }}>custom theme builder (live apply)</span>
                  {(() => {
                    const ratio = contrastRatio(customColors.bg, customColors.text);
                    const badge = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'LOW';
                    return (
                      <span
                        className="px-1.5 py-0.5 rounded font-bold"
                        style={{
                          backgroundColor: ratio >= 4.5 ? 'var(--main-color)' : 'var(--error-color)',
                          color: 'var(--bg-color)',
                        }}
                        title="WCAG contrast ratio between background and text"
                      >
                        {ratio}:1 {badge}
                      </span>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-5 gap-2 text-center text-[9px]" style={{ color: 'var(--sub-color)' }}>
                  {[
                    ['bg', 'bg'],
                    ['subAlt', 'card'],
                    ['main', 'accent'],
                    ['caret', 'caret'],
                    ['text', 'text'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex flex-col items-center gap-1 cursor-pointer">
                      <input
                        type="color"
                        value={customColors[key]}
                        onChange={(e) => applyCustomTheme({ ...customColors, [key]: e.target.value })}
                        className="w-8 h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t text-[10px]" style={{ borderColor: 'var(--border-color)' }}>
                  <span style={{ color: 'var(--sub-color)' }}>font</span>
                  <div className="flex gap-1">
                    {['jetbrains', 'pixel', 'system'].map((f) => (
                      <button
                        key={f}
                        onClick={() => selectFont(f)}
                        className="px-2 py-0.5 rounded border cursor-pointer"
                        style={{
                          backgroundColor: fontId === f ? 'var(--main-color)' : 'transparent',
                          color: fontId === f ? 'var(--bg-color)' : 'var(--sub-color)',
                          borderColor: fontId === f ? 'var(--main-color)' : 'var(--border-color)',
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* List */}
            <div className="max-h-80 overflow-y-auto custom-scrollbar py-1.5">
              {filtered.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs" style={{ color: 'var(--sub-color)' }}>
                  no matching themes
                </div>
              ) : (
                filtered.map((theme) => {
                  const isActive = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      onMouseEnter={() => previewTheme?.(theme.id)}
                      onFocus={() => previewTheme?.(theme.id)}
                      onClick={() => {
                        selectTheme(theme.id);
                        if (sfxEnabled) playSwitch();
                        closePicker();
                      }}
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--sub-alt-color)' : 'transparent',
                        color: isActive ? 'var(--main-color)' : 'var(--text-color)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-4 flex items-center justify-center shrink-0">
                          {isActive ? (
                            <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
                          ) : (
                            <Palette className="w-3 h-3 opacity-30" />
                          )}
                        </span>
                        <span className="truncate font-medium">{theme.name}</span>
                        <span className="text-[10px] uppercase opacity-50" style={{ color: 'var(--sub-color)' }}>
                          {theme.mode}
                        </span>
                      </div>

                      {/* Monkeytype 3-dot swatch */}
                      <div
                        className="flex items-center gap-1.5 px-2 py-1 rounded-full shrink-0 border"
                        style={{
                          backgroundColor: theme.bg,
                          borderColor: 'rgba(128,128,128,0.3)',
                        }}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.main }} />
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.sub }} />
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.text }} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div
              className="flex items-center justify-between px-4 py-2 border-t text-[10px]"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--sub-alt-color)',
                color: 'var(--sub-color)',
              }}
            >
              <span>{footerText}</span>
              <span>[esc] to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
