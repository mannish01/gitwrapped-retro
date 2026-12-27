import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Sparkles, Compass, RotateCcw, ZoomIn, ZoomOut, X } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 226, g: 183, b: 20 };
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 226, g: 183, b: 20 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixRgb(a, b, t) {
  const c = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * c),
    g: Math.round(a.g + (b.g - a.g) * c),
    b: Math.round(a.b + (b.b - a.b) * c),
  };
}

function rgb({ r, g, b }, a = 1) {
  return a === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_YAW = -0.62;
const DEFAULT_PITCH = 0.52;
const DEFAULT_ZOOM = 1;

export default function SlideCodeCity({ data }) {
  const { activeTheme } = useTheme();
  const canvasRef = useRef(null);
  const hitTargetsRef = useRef([]);

  // Camera state stored in ref for silky 60fps dragging without React re-renders
  const camRef = useRef({
    yaw: DEFAULT_YAW,
    pitch: DEFAULT_PITCH,
    zoom: DEFAULT_ZOOM,
    focusX: 0,
    focusZ: 0,
    targetFocusX: 0,
    targetFocusZ: 0,
    targetZoom: DEFAULT_ZOOM,
    dragging: false,
    moved: 0,
    lastX: 0,
    lastY: 0,
    pointers: new Map(),
    pinchDist: 0,
    pinching: false,
  });

  const [animateWave, setAnimateWave] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [beacon, setBeacon] = useState(true);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [displayAngles, setDisplayAngles] = useState({
    yaw: Math.round((DEFAULT_YAW * 180) / Math.PI),
    pitch: Math.round((DEFAULT_PITCH * 180) / Math.PI),
  });

  const { grid, weeks, maxCount, peakDay, total } = useMemo(() => {
    const days = data.calendar || [];
    const cols = [];
    for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7));
    const trimmed = cols.slice(Math.max(0, cols.length - 44));

    let max = 1;
    let peak = null;
    let sum = 0;
    const cells = [];

    trimmed.forEach((week, wIdx) => {
      week.forEach((day, dIdx) => {
        sum += day.count;
        if (day.count > max) max = day.count;
        if (!peak || day.count > peak.count) peak = day;
        cells.push({ w: wIdx, d: dIdx, date: day.date, count: day.count, weekday: day.weekday });
      });
    });

    return { grid: cells, weeks: trimmed.length || 1, maxCount: max, peakDay: peak, total: sum };
  }, [data.calendar]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mainRgb = hexToRgb(activeTheme.main);
    const caretRgb = hexToRgb(activeTheme.caret);
    const bgRgb = hexToRgb(activeTheme.bg);
    const subRgb = hexToRgb(activeTheme.sub);
    const subAltRgb = hexToRgb(activeTheme.subAlt);

    let rafId;
    const startTime = performance.now();
    let lastHudSync = 0;

    const draw = (now) => {
      const elapsed = (now - startTime) / 1000;
      const cam = camRef.current;

      if (autoOrbit && !cam.dragging) {
        cam.yaw += 0.0045;
      }

      // Smoothly lerp focus/zoom when inspecting a selected tower
      cam.focusX += (cam.targetFocusX - cam.focusX) * 0.1;
      cam.focusZ += (cam.targetFocusZ - cam.focusZ) * 0.1;
      if (!cam.dragging) {
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.08;
      }

      if (now - lastHudSync > 120) {
        lastHudSync = now;
        const normYaw = ((((cam.yaw * 180) / Math.PI) % 360) + 360) % 360;
        setDisplayAngles({
          yaw: Math.round(normYaw),
          pitch: Math.round((cam.pitch * 180) / Math.PI),
        });
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const W = rect.width;
      const H = rect.height;
      ctx.clearRect(0, 0, W, H);

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);

      const scale = Math.min(W / (weeks + 12), H / 16) * 0.92 * cam.zoom;
      const centerX = W * 0.5;
      const centerY = H * 0.58;

      const halfW = (weeks - 1) / 2;
      const halfD = 3;

      // Project a 3D point (x, y-up, z) -> screen (sx, sy, depth)
      const project = (x, y, z) => {
        const px = x - cam.focusX;
        const pz = z - cam.focusZ;
        const rx = px * cosY - pz * sinY;
        const rz = px * sinY + pz * cosY;
        const ry = y * cosP - rz * sinP;
        const depth = y * sinP + rz * cosP;
        return {
          sx: centerX + rx * scale,
          sy: centerY - ry * scale,
          depth,
        };
      };

      // Draw baseplate
      const bPad = 0.7;
      const bp = [
        project(-halfW - bPad, 0, -halfD - bPad),
        project(halfW + bPad, 0, -halfD - bPad),
        project(halfW + bPad, 0, halfD + bPad),
        project(-halfW - bPad, 0, halfD + bPad),
      ];
      ctx.beginPath();
      ctx.moveTo(bp[0].sx, bp[0].sy);
      for (let i = 1; i < 4; i++) ctx.lineTo(bp[i].sx, bp[i].sy);
      ctx.closePath();
      ctx.fillStyle = rgb(subAltRgb, 0.92);
      ctx.fill();
      ctx.strokeStyle = rgb(subRgb, 0.48);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Build sortable towers
      const towers = grid.map((cell) => {
        const x = cell.w - halfW;
        const z = cell.d - halfD;
        const centerProj = project(x, 0, z);
        return { ...cell, x, z, depth: centerProj.depth };
      });
      // Painter's algorithm: draw farthest (smallest depth) first
      towers.sort((a, b) => a.depth - b.depth);

      const hw = 0.42;
      const hits = [];

      const drawFace = (pts, color) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
        ctx.closePath();
        ctx.fillStyle = rgb(color);
        ctx.fill();
      };

      // Signed area check for backface culling (only draw visible outward faces)
      const isFront = (a, b, c) => (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx) > 0;

      towers.forEach((cell) => {
        const norm = cell.count > 0 ? Math.pow(cell.count / maxCount, 0.72) : 0;
        const wave = Math.sin(elapsed * 2.2 - cell.w * 0.28 + cell.d * 0.45) * 0.5 + 0.5;
        const baseH = cell.count === 0 ? 0.14 : 0.4 + norm * 8.5;
        const h = animateWave && cell.count > 0 ? baseH + wave * 0.32 * norm : baseH;

        const isPeak = peakDay && cell.date === peakDay.date && cell.count > 0;
        const isHover = hovered && hovered.date === cell.date;
        const isSelected = selected && selected.date === cell.date;

        let topC;
        let sideA;
        let sideB;
        if (isSelected) {
          topC = mixRgb(caretRgb, { r: 255, g: 255, b: 255 }, 0.35);
          sideA = mixRgb(caretRgb, bgRgb, 0.14);
          sideB = mixRgb(caretRgb, bgRgb, 0.32);
        } else if (cell.count === 0) {
          topC = mixRgb(bgRgb, subRgb, 0.28);
          sideA = mixRgb(bgRgb, subRgb, 0.17);
          sideB = mixRgb(bgRgb, subRgb, 0.22);
        } else if (isHover || (beacon && isPeak)) {
          topC = mixRgb(caretRgb, { r: 255, g: 255, b: 255 }, 0.24);
          sideA = mixRgb(caretRgb, bgRgb, 0.22);
          sideB = mixRgb(caretRgb, bgRgb, 0.4);
        } else {
          const base = mixRgb(subRgb, mainRgb, 0.25 + norm * 0.75);
          topC = mixRgb(base, { r: 255, g: 255, b: 255 }, 0.2 * norm);
          sideA = mixRgb(base, bgRgb, 0.26);
          sideB = mixRgb(base, bgRgb, 0.46);
        }

        const x0 = cell.x - hw;
        const x1 = cell.x + hw;
        const z0 = cell.z - hw;
        const z1 = cell.z + hw;

        const b0 = project(x0, 0, z0);
        const b1 = project(x1, 0, z0);
        const b2 = project(x1, 0, z1);
        const b3 = project(x0, 0, z1);

        const t0 = project(x0, h, z0);
        const t1 = project(x1, h, z0);
        const t2 = project(x1, h, z1);
        const t3 = project(x0, h, z1);

        // 4 side faces — draw whichever face the camera sees
        const fFront = [t3, t2, b2, b3];
        const fBack = [t1, t0, b0, b1];
        const fRight = [t2, t1, b1, b2];
        const fLeft = [t0, t3, b3, b0];

        if (isFront(fFront[0], fFront[1], fFront[2])) drawFace(fFront, sideA);
        if (isFront(fBack[0], fBack[1], fBack[2])) drawFace(fBack, sideA);
        if (isFront(fRight[0], fRight[1], fRight[2])) drawFace(fRight, sideB);
        if (isFront(fLeft[0], fLeft[1], fLeft[2])) drawFace(fLeft, sideB);

        // Top face
        drawFace([t0, t1, t2, t3], topC);

        // Peak beacon beam or selected tower inspection pin
        if ((beacon && isPeak) || isSelected) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);
          const tip = project(cell.x, h + (isSelected ? 2.8 : 2.2) + pulse * 0.5, cell.z);
          const baseTop = project(cell.x, h, cell.z);
          ctx.beginPath();
          ctx.moveTo(baseTop.sx, baseTop.sy);
          ctx.lineTo(tip.sx, tip.sy);
          ctx.strokeStyle = rgb(caretRgb, isSelected ? 0.95 : 0.78);
          ctx.lineWidth = isSelected ? 2 : 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tip.sx, tip.sy, (isSelected ? 3.5 : 2.5) + pulse * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = rgb(caretRgb, 0.98);
          ctx.fill();
        }

        const minX = Math.min(t0.sx, t1.sx, t2.sx, t3.sx, b0.sx, b1.sx, b2.sx, b3.sx);
        const maxX = Math.max(t0.sx, t1.sx, t2.sx, t3.sx, b0.sx, b1.sx, b2.sx, b3.sx);
        const minY = Math.min(t0.sy, t1.sy, t2.sy, t3.sy);
        const maxY = Math.max(b0.sy, b1.sy, b2.sy, b3.sy);

        hits.push({
          date: cell.date,
          count: cell.count,
          weekday: cell.weekday,
          w: cell.w,
          d: cell.d,
          x: cell.x,
          z: cell.z,
          minX,
          maxX,
          minY,
          maxY,
        });
      });

      hitTargetsRef.current = hits;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [grid, weeks, maxCount, peakDay, animateWave, autoOrbit, beacon, hovered, selected, activeTheme]);

  const getPinchDistance = (pointers) => {
    const pts = Array.from(pointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const cam = camRef.current;
    cam.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (cam.pointers.size >= 2) {
      cam.pinching = true;
      cam.dragging = false;
      cam.pinchDist = getPinchDistance(cam.pointers);
      setHovered(null);
      setIsDragging(false);
      return;
    }

    cam.pinching = false;
    cam.dragging = true;
    cam.moved = 0;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const cam = camRef.current;
    if (cam.pointers.has(e.pointerId)) {
      cam.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom on mobile/touch devices
    if (cam.pointers.size >= 2) {
      const dist = getPinchDistance(cam.pointers);
      if (cam.pinchDist > 0 && dist > 0) {
        const scaleFactor = dist / cam.pinchDist;
        const nextZoom = Math.max(0.55, Math.min(2.2, cam.zoom * scaleFactor));
        cam.zoom = nextZoom;
        cam.targetZoom = nextZoom;
      }
      cam.pinchDist = dist;
      cam.pinching = true;
      setHovered(null);
      return;
    }

    if (cam.dragging) {
      const dx = e.clientX - cam.lastX;
      const dy = e.clientY - cam.lastY;
      cam.moved += Math.hypot(dx, dy);
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.yaw += dx * 0.0085;
      cam.pitch = Math.max(0.18, Math.min(1.22, cam.pitch + dy * 0.0065));
      setHovered(null);
      return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const targets = hitTargetsRef.current;
    let found = null;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (mx >= t.minX && mx <= t.maxX && my >= t.minY && my <= t.maxY) {
        found = t;
        break;
      }
    }
    setHovered(found);
  };

  const handlePointerUp = (e, allowTap = true) => {
    const cam = camRef.current;
    const wasPinching = cam.pinching || cam.pointers.size >= 2;
    const wasTap = allowTap && !wasPinching && cam.dragging && cam.moved < 6;

    if (e?.pointerId !== undefined) {
      cam.pointers.delete(e.pointerId);
    } else {
      cam.pointers.clear();
    }

    if (cam.pointers.size < 2) {
      cam.pinchDist = 0;
    }

    // If one finger remains after a pinch, transition cleanly back to orbiting
    if (cam.pointers.size === 1) {
      const remaining = Array.from(cam.pointers.values())[0];
      cam.pinching = false;
      cam.dragging = true;
      cam.moved = 10; // prevent tap selection after pinch lift
      cam.lastX = remaining.x;
      cam.lastY = remaining.y;
      setIsDragging(true);
      return;
    }

    cam.pinching = false;
    cam.dragging = false;
    setIsDragging(false);

    if (wasTap && e?.clientX !== undefined) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const targets = hitTargetsRef.current;
      let found = null;
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (mx >= t.minX && mx <= t.maxX && my >= t.minY && my <= t.maxY) {
          found = t;
          break;
        }
      }
      if (found) {
        setSelected(found);
        cam.targetFocusX = found.x;
        cam.targetFocusZ = found.z;
        cam.targetZoom = Math.max(cam.zoom, 1.38);
      } else {
        setSelected(null);
        cam.targetFocusX = 0;
        cam.targetFocusZ = 0;
        cam.targetZoom = DEFAULT_ZOOM;
      }
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    const nextZoom = Math.max(0.55, Math.min(1.9, camRef.current.zoom + delta));
    camRef.current.zoom = nextZoom;
    camRef.current.targetZoom = nextZoom;
  };

  const clearSelection = () => {
    setSelected(null);
    camRef.current.targetFocusX = 0;
    camRef.current.targetFocusZ = 0;
    camRef.current.targetZoom = DEFAULT_ZOOM;
  };

  const resetCamera = () => {
    camRef.current.yaw = DEFAULT_YAW;
    camRef.current.pitch = DEFAULT_PITCH;
    camRef.current.zoom = DEFAULT_ZOOM;
    camRef.current.targetZoom = DEFAULT_ZOOM;
    camRef.current.targetFocusX = 0;
    camRef.current.targetFocusZ = 0;
    setSelected(null);
  };

  const zoomBy = (delta) => {
    const nextZoom = Math.max(0.55, Math.min(1.9, camRef.current.zoom + delta));
    camRef.current.zoom = nextZoom;
    camRef.current.targetZoom = nextZoom;
  };

  // Compute week breakdown for the selected tower inspector
  const selectedWeekDays = useMemo(() => {
    if (!selected) return [];
    return grid.filter((c) => c.w === selected.w).sort((a, b) => a.d - b.d);
  }, [grid, selected]);
  const selectedWeekTotal = selectedWeekDays.reduce((acc, c) => acc + c.count, 0);
  const selectedWeekMax = Math.max(1, ...selectedWeekDays.map((c) => c.count));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-6xl mx-auto flex flex-col items-center gap-2 text-center"
    >
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Drag to Explore Your <span style={{ color: 'var(--main-color)' }}>Code City</span>
      </h2>
      <p className="text-xs max-w-lg" style={{ color: 'var(--sub-color)' }}>
        drag to orbit 360° · scroll to zoom · <span style={{ color: 'var(--main-color)' }}>click any tower</span> to zoom &amp; inspect
      </p>

      {/* Free-flowing unboxed 3D canvas stage — zero clipping when orbiting */}
      <div
        className="relative w-full mt-1 select-none touch-none"
        style={{ height: 'clamp(340px, 56vh, 520px)' }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={(e) => handlePointerUp(e, false)}
          onPointerLeave={(e) => {
            handlePointerUp(e, false);
            setHovered(null);
          }}
          onWheel={handleWheel}
          className={`w-full h-full block touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        />

        {/* Subtle Floating HUD left */}
        <div
          className="absolute top-2 left-2 sm:left-6 text-left text-[10px] sm:text-xs px-2.5 py-1.5 rounded-lg border pointer-events-none"
          style={{ backgroundColor: 'color-mix(in srgb, var(--sub-alt-color) 75%, transparent)', borderColor: 'var(--border-color)', color: 'var(--sub-color)' }}
        >
          <div>
            total: <span style={{ color: 'var(--text-color)' }}>{total.toLocaleString()}</span> commits
          </div>
          <div>
            yaw <span style={{ color: 'var(--main-color)' }}>{displayAngles.yaw}°</span> · tilt{' '}
            <span style={{ color: 'var(--caret-color)' }}>{displayAngles.pitch}°</span>
          </div>
        </div>

        {/* Selected Tower Inspector Popup */}
        {selected && (
          <div
            className="absolute top-2 right-2 sm:right-6 w-56 text-left text-[11px] p-3 rounded-xl border"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-color) 92%, transparent)',
              borderColor: 'var(--caret-color)',
              color: 'var(--text-color)',
            }}
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div>
                <div className="font-bold text-sm leading-tight" style={{ color: 'var(--caret-color)' }}>
                  {selected.count} {selected.count === 1 ? 'commit' : 'commits'}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                  {WEEKDAYS[selected.weekday]} · {selected.date}
                </div>
              </div>
              <button
                onClick={clearSelection}
                className="p-0.5 rounded cursor-pointer hover:opacity-80"
                style={{ color: 'var(--sub-color)' }}
                title="Close inspector"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px] py-1.5 border-y my-1.5" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <span style={{ color: 'var(--sub-color)' }}>% of peak</span>
                <div className="font-bold tabular-nums">{Math.round((selected.count / maxCount) * 100)}%</div>
              </div>
              <div>
                <span style={{ color: 'var(--sub-color)' }}>% of year</span>
                <div className="font-bold tabular-nums">{total > 0 ? ((selected.count / total) * 100).toFixed(1) : '0.0'}%</div>
              </div>
            </div>

            <div className="text-[10px] mb-1 flex justify-between" style={{ color: 'var(--sub-color)' }}>
              <span>week total</span>
              <span style={{ color: 'var(--text-color)' }}>{selectedWeekTotal} ({(selectedWeekTotal / 7).toFixed(1)}/d)</span>
            </div>
            <div className="flex items-end gap-1 h-7">
              {selectedWeekDays.map((day) => {
                const isThis = day.date === selected.date;
                const bh = Math.max(12, Math.round((day.count / selectedWeekMax) * 100));
                return (
                  <div
                    key={day.date}
                    className="flex-1 rounded-sm"
                    title={`${WEEKDAYS[day.weekday]}: ${day.count}`}
                    style={{
                      height: `${bh}%`,
                      backgroundColor: isThis ? 'var(--caret-color)' : day.count > 0 ? 'var(--main-color)' : 'var(--border-color)',
                      opacity: isThis ? 1 : 0.55,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Subtle Floating HUD right */}
        {!selected && hovered ? (
          <div
            className="absolute top-2 right-2 sm:right-6 text-right text-[10px] sm:text-xs px-2.5 py-1.5 rounded-lg border pointer-events-none"
            style={{ backgroundColor: 'color-mix(in srgb, var(--bg-color) 85%, transparent)', borderColor: 'var(--main-color)', color: 'var(--text-color)' }}
          >
            <div className="font-bold" style={{ color: 'var(--main-color)' }}>
              {hovered.count} {hovered.count === 1 ? 'commit' : 'commits'}
            </div>
            <div style={{ color: 'var(--sub-color)' }}>
              {WEEKDAYS[hovered.weekday]} · {hovered.date}
            </div>
          </div>
        ) : !selected && peakDay ? (
          <div
            className="absolute top-2 right-2 sm:right-6 text-right text-[10px] sm:text-xs px-2.5 py-1.5 rounded-lg border pointer-events-none"
            style={{ backgroundColor: 'color-mix(in srgb, var(--sub-alt-color) 75%, transparent)', borderColor: 'var(--border-color)', color: 'var(--sub-color)' }}
          >
            <div>
              peak: <span style={{ color: 'var(--caret-color)' }}>{peakDay.count}</span> commits
            </div>
            <div>{peakDay.date}</div>
          </div>
        ) : null}

        {/* Floating Controls */}
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] sm:w-auto flex items-center gap-1 sm:gap-1.5 flex-wrap justify-center">
          <button
            onClick={() => setAutoOrbit((o) => !o)}
            className="retro-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={autoOrbit ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="Auto-orbit camera"
          >
            <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> orbit
          </button>
          <button
            onClick={() => setAnimateWave((w) => !w)}
            className="retro-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={animateWave ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
          >
            {animateWave ? <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" />} wave
          </button>
          <button
            onClick={() => setBeacon((b) => !b)}
            className="retro-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            style={beacon ? { borderColor: 'var(--caret-color)', color: 'var(--caret-color)' } : undefined}
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> beacon
          </button>
          <button
            onClick={() => zoomBy(0.18)}
            className="retro-btn px-1.5 sm:px-2 py-1 rounded text-[10px] sm:text-[11px] cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            onClick={() => zoomBy(-0.18)}
            className="retro-btn px-1.5 sm:px-2 py-1 rounded text-[10px] sm:text-[11px] cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            onClick={resetCamera}
            className="retro-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Reset camera angle"
          >
            <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> reset
          </button>
        </div>
      </div>
    </motion.div>
  );
}
