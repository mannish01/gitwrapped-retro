import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { THEMES, DEFAULT_THEME_ID, getThemeById, applyThemeToDocument } from './themes';

const THEME_KEY = 'gw_retro_theme';
const CRT_KEY = 'gw_retro_crt';
const SFX_KEY = 'gw_retro_sfx';
const FONT_KEY = 'gw_retro_font';

const FONTS = {
  jetbrains: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  pixel: "'Silkscreen', 'JetBrains Mono', monospace",
  system: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || DEFAULT_THEME_ID;
    } catch {
      return DEFAULT_THEME_ID;
    }
  });
  const [previewId, setPreviewId] = useState(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const [crtEnabled, setCrtEnabled] = useState(() => {
    try {
      const v = localStorage.getItem(CRT_KEY);
      return v === null ? true : v === 'true';
    } catch {
      return true;
    }
  });

  const [sfxEnabled, setSfxEnabled] = useState(() => {
    try {
      return localStorage.getItem(SFX_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [fontId, setFontId] = useState(() => {
    try {
      return localStorage.getItem(FONT_KEY) || 'jetbrains';
    } catch {
      return 'jetbrains';
    }
  });

  useEffect(() => {
    document.body.style.fontFamily = FONTS[fontId] || FONTS.jetbrains;
  }, [fontId]);

  const selectFont = useCallback((id) => {
    const next = FONTS[id] ? id : 'jetbrains';
    setFontId(next);
    try {
      localStorage.setItem(FONT_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const activeTheme = getThemeById(previewId || themeId);
  const savedTheme = getThemeById(themeId);

  useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-crt', crtEnabled ? 'on' : 'off');
  }, [crtEnabled]);

  const selectTheme = useCallback((id) => {
    const valid = getThemeById(id);
    setThemeId(valid.id);
    setPreviewId(null);
    try {
      localStorage.setItem(THEME_KEY, valid.id);
    } catch {
      // ignore
    }
  }, []);

  const previewTheme = useCallback((id) => {
    setPreviewId(id || null);
  }, []);

  const randomTheme = useCallback(() => {
    const others = THEMES.filter((t) => t.id !== themeId);
    const pick = others[Math.floor(Math.random() * others.length)] || THEMES[0];
    selectTheme(pick.id);
  }, [themeId, selectTheme]);

  const toggleCrt = useCallback(() => {
    setCrtEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(CRT_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SFX_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const [themeToast, setThemeToast] = useState(null);
  const previewTimerRef = null;

  const cycleTheme = useCallback(
    (delta) => {
      const idx = THEMES.findIndex((t) => t.id === themeId);
      const nextIdx = (idx + delta + THEMES.length) % THEMES.length;
      const next = THEMES[nextIdx];
      selectTheme(next.id);
      setThemeToast(next.name);
      setTimeout(() => setThemeToast((cur) => (cur === next.name ? null : cur)), 1400);
    },
    [themeId, selectTheme]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPickerOpen((open) => !open);
        return;
      }
      if (!typing && e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        cycleTheme(1);
        return;
      }
      if (!typing && e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        cycleTheme(-1);
        return;
      }
      if (!typing && e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsPickerOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleTheme]);

  const closePicker = useCallback(() => {
    setIsPickerOpen(false);
    setPreviewId(null);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        themes: THEMES,
        themeId,
        activeTheme,
        savedTheme,
        selectTheme,
        previewTheme,
        randomTheme,
        crtEnabled,
        toggleCrt,
        sfxEnabled,
        toggleSfx,
        fontId,
        selectFont,
        isPickerOpen,
        openPicker: () => setIsPickerOpen(true),
        closePicker,
      }}
    >
      {children}
      {themeToast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[400] px-3.5 py-1.5 rounded-full border text-xs font-mono shadow-xl pointer-events-none"
          style={{
            backgroundColor: 'var(--bg-color)',
            borderColor: 'var(--main-color)',
            color: 'var(--main-color)',
          }}
        >
          theme: {themeToast}
        </div>
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
