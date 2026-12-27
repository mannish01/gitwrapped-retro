import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';

const SHORTCUTS = [
  { keys: 'T  /  Ctrl+K', desc: 'open theme palette (hover to preview)' },
  { keys: 'Shift + ← / →', desc: 'cycle through all 22 themes' },
  { keys: '←  /  →', desc: 'previous / next wrapped slide' },
  { keys: 'Space', desc: 'toggle story auto-play mode' },
  { keys: 'WASD / Arrows', desc: 'steer Commit Snake (arcade slide)' },
  { keys: '?', desc: 'toggle this shortcut cheat-sheet' },
  { keys: 'Esc', desc: 'close modal / return home' },
];

export default function ShortcutModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[320] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(6px)' }}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="retro-panel rounded-xl w-full max-w-md overflow-hidden font-mono"
            style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)' }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--sub-alt-color)' }}
            >
              <span className="text-xs font-bold uppercase tracking-widest flex items-center gap-2" style={{ color: 'var(--main-color)' }}>
                <Keyboard className="w-4 h-4" /> keyboard shortcuts
              </span>
              <button onClick={onClose} className="cursor-pointer hover:opacity-80" style={{ color: 'var(--sub-color)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-3 py-1.5 border-b last:border-b-0 text-xs"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <kbd
                    className="px-2 py-0.5 rounded border text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: 'var(--sub-alt-color)',
                      borderColor: 'var(--main-color)',
                      color: 'var(--main-color)',
                    }}
                  >
                    {item.keys}
                  </kbd>
                  <span className="text-right" style={{ color: 'var(--text-color)' }}>
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
