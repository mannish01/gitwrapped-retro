/**
 * Zero-dependency 10-second vertical (720x1280) Story Reel exporter
 * Uses offscreen Canvas + MediaRecorder to produce a theme-matched .webm video.
 */

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function drawDots(ctx, W, H, color) {
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  for (let y = 32; y < H; y += 36) {
    for (let x = 24; x < W; x += 36) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportStoryReel({ data, theme, onProgress }) {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported in this browser.');
  }

  const W = 720;
  const H = 1280;
  const FPS = 30;
  const DURATION_MS = 10000;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const stream = canvas.captureStream(FPS);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const s = data.stats || {};
  const g = data.gamified || {};
  const topLang = data.languages?.[0]?.name || 'Polyglot';
  const totalCommits = s.totalCommits || 0;
  const streak = s.longestStreak || 0;
  const activeDays = s.activeDays || 0;
  const powerScore = g.powerScore || 0;
  const calendar = (data.calendar || []).slice(-196); // last 28 weeks
  const cols = [];
  for (let i = 0; i < calendar.length; i += 7) cols.push(calendar.slice(i, i + 7));
  const maxDaily = Math.max(1, ...calendar.map((d) => d.count || 0));

  const done = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = (err) => reject(err);
  });

  recorder.start();
  const t0 = performance.now();

  const renderFrame = () => {
    const elapsed = performance.now() - t0;
    const p = Math.min(1, elapsed / DURATION_MS);
    onProgress?.(Math.round(p * 100));

    // Base background
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);
    drawDots(ctx, W, H, theme.border);

    // Subtle top progress bar
    ctx.fillStyle = theme.subAlt;
    ctx.fillRect(48, 48, W - 96, 6);
    ctx.fillStyle = theme.main;
    ctx.fillRect(48, 48, (W - 96) * p, 6);

    // Small persistent footer watermark
    ctx.fillStyle = theme.sub;
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('gitwrapped // @mannish01', W / 2, H - 56);

    // SCENE 1: Intro (0 - 2.0s)
    if (elapsed < 2000) {
      const k = easeOutCubic(elapsed / 700);
      ctx.globalAlpha = k;
      ctx.fillStyle = theme.sub;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText('YEAR IN CODE RECAP', W / 2, H * 0.39);

      ctx.fillStyle = theme.main;
      ctx.font = '700 72px "JetBrains Mono", monospace';
      ctx.fillText('gitwrapped', W / 2, H * 0.48);

      ctx.fillStyle = theme.text;
      ctx.font = '700 38px "JetBrains Mono", monospace';
      ctx.fillText(`@${data.username}`, W / 2, H * 0.56);

      ctx.fillStyle = theme.caret;
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText(String(s.selectedYear || 'LAST 365 DAYS'), W / 2, H * 0.62);
      ctx.globalAlpha = 1;
    }

    // SCENE 2: Big Counters (2.0 - 4.2s)
    else if (elapsed < 4200) {
      const local = (elapsed - 2000) / 1400;
      const k = easeOutCubic(local);

      ctx.fillStyle = theme.sub;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText('COMMIT TELEMETRY', W / 2, H * 0.25);

      ctx.fillStyle = theme.main;
      ctx.font = '700 120px "JetBrains Mono", monospace';
      ctx.fillText(Math.round(totalCommits * k).toLocaleString(), W / 2, H * 0.40);

      ctx.fillStyle = theme.text;
      ctx.font = '600 30px "JetBrains Mono", monospace';
      ctx.fillText('TOTAL COMMITS', W / 2, H * 0.46);

      // Two side-by-side stat cards
      const cardW = 280;
      const cardH = 170;
      const y = H * 0.56;

      drawRoundedRect(ctx, 64, y, cardW, cardH, 20);
      ctx.fillStyle = theme.subAlt;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundedRect(ctx, W - 64 - cardW, y, cardW, cardH, 20);
      ctx.fillStyle = theme.subAlt;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.caret;
      ctx.font = '700 62px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(streak * k)}d`, 64 + cardW / 2, y + 88);
      ctx.fillStyle = theme.sub;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText('MAX STREAK', 64 + cardW / 2, y + 132);

      ctx.fillStyle = theme.text;
      ctx.font = '700 62px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(activeDays * k)}`, W - 64 - cardW / 2, y + 88);
      ctx.fillStyle = theme.sub;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText('ACTIVE DAYS', W - 64 - cardW / 2, y + 132);
    }

    // SCENE 3: Heatmap Painting (4.2 - 6.5s)
    else if (elapsed < 6500) {
      const local = (elapsed - 4200) / 1800;
      const shownCols = Math.ceil(cols.length * Math.min(1, local));

      ctx.fillStyle = theme.sub;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText('CONTRIBUTION RHYTHM', W / 2, H * 0.30);

      ctx.fillStyle = theme.text;
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText(`${topLang} · ${activeDays} active days`, W / 2, H * 0.36);

      const cell = 17;
      const gap = 5;
      const gridW = cols.length * (cell + gap) - gap;
      const startX = (W - gridW) / 2;
      const startY = H * 0.44;

      for (let c = 0; c < shownCols; c++) {
        const col = cols[c];
        for (let r = 0; r < col.length; r++) {
          const cnt = col[r]?.count || 0;
          const x = startX + c * (cell + gap);
          const y = startY + r * (cell + gap);
          ctx.fillStyle = cnt === 0 ? theme.subAlt : theme.main;
          ctx.globalAlpha = cnt === 0 ? 0.65 : Math.min(1, 0.25 + (cnt / maxDaily) * 0.75);
          drawRoundedRect(ctx, x, y, cell, cell, 4);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = theme.main;
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(`peak day: ${maxDaily} commits`, W / 2, H * 0.64);
    }

    // SCENE 4: Archetype & Power Score (6.5 - 8.5s)
    else if (elapsed < 8500) {
      const k = easeOutCubic((elapsed - 6500) / 700);
      ctx.fillStyle = theme.sub;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText('CLASS ASSIGNED', W / 2, H * 0.34);

      drawRoundedRect(ctx, 56, H * 0.38, W - 112, 310, 24);
      ctx.fillStyle = theme.subAlt;
      ctx.fill();
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = theme.main;
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.fillText(g.archetype || 'The Developer', W / 2, H * 0.48);

      ctx.fillStyle = theme.caret;
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(`${g.tier || 'Builder'} · ${powerScore.toLocaleString()} pts`, W / 2, H * 0.545);

      const barW = W - 190;
      const pct = Math.min(1, powerScore / 12000) * k;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(95, H * 0.585, barW, 18);
      ctx.fillStyle = theme.main;
      ctx.fillRect(95, H * 0.585, Math.max(12, barW * pct), 18);
    }

    // SCENE 5: Outro Card (8.5 - 10s)
    else {
      ctx.fillStyle = theme.main;
      ctx.font = '700 58px "JetBrains Mono", monospace';
      ctx.fillText('gitwrapped', W / 2, H * 0.38);

      ctx.fillStyle = theme.text;
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText(`@${data.username}`, W / 2, H * 0.45);

      ctx.fillStyle = theme.sub;
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(`${totalCommits.toLocaleString()} commits · ${streak}d streak · ${topLang}`, W / 2, H * 0.52);

      drawRoundedRect(ctx, 110, H * 0.59, W - 220, 74, 14);
      ctx.fillStyle = theme.main;
      ctx.fill();
      ctx.fillStyle = theme.bg;
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText('unwrap yours free →', W / 2, H * 0.59 + 46);

      ctx.fillStyle = theme.sub;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('gitwrapped-retro.mannish01.workers.dev', W / 2, H * 0.70);
    }

    if (elapsed < DURATION_MS) {
      requestAnimationFrame(renderFrame);
    } else {
      recorder.stop();
    }
  };

  requestAnimationFrame(renderFrame);
  const blob = await done;
  onProgress?.(100);
  return blob;
}
