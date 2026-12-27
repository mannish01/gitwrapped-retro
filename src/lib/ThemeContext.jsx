import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { THEMES, DEFAULT_THEME_ID, getThemeById, applyThemeToDocument } from './themes';

const THEME_KEY = 'gw_retro_theme';
const CRT_KEY = 'gw_retro_crt';
const SFX_KEY = 'gw_retro_sfx';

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

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPickerOpen((open) => !open);
        return;
      }
      if (!typing && e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsPickerOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
        isPickerOpen,
        openPicker: () => setIsPickerOpen(true),
        closePicker,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
