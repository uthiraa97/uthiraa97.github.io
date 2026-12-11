/*
 * Interactive Bloch sphere, drawn on a 2D canvas with an orthographic
 * projection. No libraries.
 *
 * A pure qubit state  |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩
 * maps to the point   (sinθ cosφ, sinθ sinφ, cosθ) on the unit sphere.
 *
 * When idle the state precesses about z, like a spin in a magnetic field
 * (unless the visitor prefers reduced motion).
 */
(function () {
  'use strict';

  const canvas = document.getElementById('bloch');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const ketEl = document.getElementById('ket');

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // State
  let theta = 0.78;          // polar angle, [0, π]
  let phi = Math.PI / 4;     // azimuth
  const yaw = -0.55;         // camera rotation about z
  const pitch = 0.32;        // camera tilt (look down slightly)
  let idleUntil = 0;         // timestamp until which precession is paused
  let visible = true;
  let colors = {};

  // ---- Theme colours come from CSS custom properties ----------------
  function readColors() {
    const s = getComputedStyle(document.documentElement);
    const v = (n) => s.getPropertyValue(n).trim();
    colors = {
      ink: v('--ink'), muted: v('--muted'), rule: v('--rule'),
      accent: v('--accent'), accent2: v('--accent-2'), sphere: v('--sphere'),
      font: v('--serif') || 'Georgia, serif',
    };
  }
  readColors();
  document.addEventListener('themechange', () => { readColors(); draw(); });

  // ---- Canvas sizing for sharp rendering on HiDPI screens ------------
  let size = 440, R = 160, cx = 220, cy = 220;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = canvas.clientWidth || 440;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = size * 0.36;
    cx = cy = size / 2;
    draw();
  }

  // ---- Projection ----------------------------------------------------
  // Returns screen coords and depth (depth > 0 means behind the sphere's centre plane).
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  function project(x, y, z) {
    const x1 = x * cy_ - y * sy_;
    const y1 = x * sy_ + y * cy_;
    const y2 = y1 * cp - z * sp;
    const z2 = y1 * sp + z * cp;
    return { x: cx + R * x1, y: cy - R * z2, d: y2 };
  }

  // Draw a parametrised curve; back half dashed and faint.
  function curve(fn, color, width) {
    const N = 120;
    let prev = project(...fn(0));
    for (let i = 1; i <= N; i++) {
      const p = project(...fn((i / N) * Math.PI * 2));
      const back = (p.d + prev.d) / 2 > 0;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.globalAlpha = back ? 0.35 : 0.9;
      ctx.setLineDash(back ? [3, 4] : []);
      ctx.lineWidth = width;
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      prev = p;
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
  }

  function line(a, b, color, width, dash) {
    const p = project(...a), q = project(...b);
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(text, pt, color, dx, dy) {
    const p = project(...pt);
    ctx.fillStyle = color;
    ctx.font = `${Math.round(size * 0.043)}px ${colors.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, p.x + (dx || 0), p.y + (dy || 0));
  }

  // ---- Render --------------------------------------------------------
  function draw() {
    ctx.clearRect(0, 0, size, size);

    // Sphere body
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = colors.sphere;
    ctx.fill();
    ctx.strokeStyle = colors.muted;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Great circles: equator and two meridians
    curve((t) => [Math.cos(t), Math.sin(t), 0], colors.muted, 1);
    curve((t) => [Math.cos(t), 0, Math.sin(t)], colors.rule, 1);
    curve((t) => [0, Math.cos(t), Math.sin(t)], colors.rule, 1);

    // Axes
    const ax = 1.18;
    line([-1, 0, 0], [ax, 0, 0], colors.muted, 1, [2, 4]);
    line([0, -1, 0], [0, ax, 0], colors.muted, 1, [2, 4]);
    line([0, 0, -1], [0, 0, ax], colors.muted, 1, [2, 4]);

    label('|0⟩', [0, 0, 1.3], colors.ink);
    label('|1⟩', [0, 0, -1.3], colors.accent2);
    label('|+⟩', [1.32, 0, 0], colors.muted);
    label('|+i⟩', [0, 1.36, 0], colors.muted);

    // State vector
    const st = Math.sin(theta);
    const v = [st * Math.cos(phi), st * Math.sin(phi), Math.cos(theta)];
    const foot = [v[0], v[1], 0];

    // Drop line to equatorial plane and the azimuth arc
    line(v, foot, colors.accent, 1, [3, 3]);
    line([0, 0, 0], foot, colors.accent, 1, [3, 3]);

    const o = project(0, 0, 0), p = project(...v);
    ctx.beginPath();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // Arrow head (a glowing dot reads better than a 2D arrowhead in 3D)
    ctx.beginPath();
    ctx.arc(p.x, p.y, size * 0.016, 0, Math.PI * 2);
    ctx.fillStyle = colors.accent;
    ctx.shadowColor = colors.accent;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;

    label('ψ', v.map((c) => c * 1.16), colors.accent, 0, -2);

    // Centre
    ctx.beginPath();
    ctx.arc(o.x, o.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = colors.muted;
    ctx.fill();

    updateKet();
  }

  function updateKet() {
    if (!ketEl) return;
    const a = Math.cos(theta / 2);
    const b = Math.sin(theta / 2);
    let ph = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const phPi = (ph / Math.PI).toFixed(2);
    ketEl.innerHTML =
      `|ψ⟩ = ${a.toFixed(2)}|0⟩ + ${b.toFixed(2)}e<sup>i·${phPi}π</sup>|1⟩`;
  }

  // ---- Interaction ---------------------------------------------------
  let dragging = false, lastX = 0, lastY = 0;
  const pause = () => { idleUntil = performance.now() + 3500; };

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    pause();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const k = 3 / size;
    phi += (e.clientX - lastX) * k * 1.4;
    theta = Math.min(Math.PI, Math.max(0, theta + (e.clientY - lastY) * k));
    lastX = e.clientX; lastY = e.clientY;
    pause();
    draw();
  });
  const end = () => { dragging = false; pause(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  canvas.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.2 : 0.06;
    const keys = {
      ArrowLeft: () => (phi -= step),
      ArrowRight: () => (phi += step),
      ArrowUp: () => (theta = Math.max(0, theta - step)),
      ArrowDown: () => (theta = Math.min(Math.PI, theta + step)),
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); pause(); draw(); }
  });

  // ---- Animation: Larmor-style precession while idle ----------------
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(now - last, 50);
    last = now;
    if (visible && !dragging && !reduceMotion.matches && now > idleUntil) {
      phi += dt * 0.00035;
      draw();
    }
    requestAnimationFrame(tick);
  }

  // Only animate while the sphere is on screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; })
      .observe(canvas);
  }

  window.addEventListener('resize', resize);
  // Redraw once web fonts have loaded so the ket labels use the serif.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  resize();
  requestAnimationFrame(tick);
})();
