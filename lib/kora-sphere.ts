/*
 * Kora Sphere: the animated 3D energy mesh from the Naneo website (Naneo_Kora_Sphere/home-kora-sphere.js),
 * drawn with Canvas 2D and no external model or loader. The drawing is unchanged; this port adds a cleanup
 * function so a React page can mount and unmount it without leaving observers, listeners or frames running.
 *
 * `canvas` is drawn edge to edge; `ball` (optional) gets the gentle float through `--hki-sphere-float`.
 */
export function startKoraSphere(canvas: HTMLCanvasElement, ball?: HTMLElement | null): () => void {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return () => {};
  const motion = matchMedia("(prefers-reduced-motion: reduce)"), quiet = () => motion.matches;
  const count = 320, golden = Math.PI * (3 - Math.sqrt(5));
  const points = Array.from({ length: count }, (_, i) => { const y = 1 - (i + .5) * 2 / count, r = Math.sqrt(1 - y * y), a = i * golden; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r }; });
  const links: [number, number][] = [];
  for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) { const a = points[i], b = points[j], distance = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2; if (distance < .11) links.push([i, j]); }
  let width = 300, height = 300, frame = 0, visible = false, time = 0, previous = 0, paintedAt = 0, stopped = false;

  function draw(t: number) {
    const c = ctx!;
    c.clearRect(0, 0, width, height);
    const x0 = width / 2, y0 = height / 2, radius = Math.min(width, height) * .305;
    const rotation = t * .045 + .28, cs = Math.cos(rotation), sn = Math.sin(rotation);
    function project(x: number, y: number, z: number) {
      const xx = x * cs + z * sn, zz = z * cs - x * sn, yy = y * .982 - zz * .189, depth = y * .189 + zz * .982;
      const perspective = 5.8 / (5.8 - depth);
      return { x: x0 + xx * radius * perspective, y: y0 + yy * radius * perspective, z: depth, scale: perspective };
    }
    // Almost empty inside: the soft blue light is carried by the shell and its ribbons.
    const halo = c.createRadialGradient(x0, y0, radius * .65, x0, y0, radius * 1.38);
    halo.addColorStop(0, "rgba(61,166,255,0)"); halo.addColorStop(.42, "rgba(49,169,255,.035)"); halo.addColorStop(.63, "rgba(58,176,255,.024)"); halo.addColorStop(1, "rgba(58,176,255,0)");
    c.fillStyle = halo; c.beginPath(); c.arc(x0, y0, radius * 1.38, 0, Math.PI * 2); c.fill();
    const projection = points.map(p => project(p.x, p.y, p.z));
    // The fine network stays as a very transparent structural layer.
    for (let band = 0; band < 3; band++) {
      const depth = (band + .5) / 3; c.beginPath();
      for (const [a, b] of links) { const pa = projection[a], pb = projection[b], d = Math.max(0, Math.min(.999, (pa.z + pb.z + 2) / 4)); if (Math.floor(d * 3) !== band) continue; c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); }
      c.strokeStyle = `rgba(36,143,249,${(.025 + depth * .07).toFixed(3)})`; c.lineWidth = .38; c.stroke();
    }
    for (let i = 0; i < projection.length; i += 3) { const p = projection[i], depth = (p.z + 1) / 2; c.fillStyle = `rgba(65,172,255,${(.08 + depth * .19).toFixed(3)})`; c.beginPath(); c.arc(p.x, p.y, .48 * p.scale, 0, Math.PI * 2); c.fill(); }

    // Seven differently oriented, wavy great-circle ribbons on the same shell; each is a bundle of fine
    // strands with its back half kept translucent.
    const ribbonTilts = [.12, .38, -.46, .92, -1.08, 1.37, -1.43];
    ribbonTilts.forEach((tilt, index) => {
      const phase = index * 1.271, twist = index * .41 - .9;
      const cTilt = Math.cos(tilt), sTilt = Math.sin(tilt), cTwist = Math.cos(twist), sTwist = Math.sin(twist);
      for (let strand = -5; strand <= 5; strand++) {
        const path: ReturnType<typeof project>[] = [];
        for (let step = 0; step <= 96; step++) {
          const u = step / 96 * Math.PI * 2;
          const flow = .10 * Math.sin(u * 2 + phase + t * .24) + .04 * Math.sin(u * 5 - phase - t * .16);
          const spread = strand * (.008 + .018 * (.5 + .5 * Math.sin(u * 3 + phase + t * .15)));
          const displacement = flow + spread;
          let x = Math.cos(u), y = Math.sin(u) * cTilt - displacement * sTilt, z = Math.sin(u) * sTilt + displacement * cTilt;
          const length = Math.hypot(x, y, z), radial = 1 + .006 * Math.sin(u * 4 + phase + strand * .25 + t * .16);
          x = x / length * radial; y = y / length * radial; z = z / length * radial;
          path.push(project(x * cTwist - y * sTwist, x * sTwist + y * cTwist, z));
        }
        for (let depthBand = 0; depthBand < 4; depthBand++) {
          c.beginPath(); let segments = 0;
          for (let step = 1; step < path.length; step++) {
            const a = path[step - 1], b = path[step], depth = Math.max(0, Math.min(.999, (a.z + b.z + 2) / 4));
            if (Math.floor(depth * 4) !== depthBand) continue;
            c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); segments++;
          }
          if (!segments) continue;
          const near = (depthBand + .5) / 4, centre = 1 - Math.abs(strand) / 7;
          const alpha = (.06 + near * .52) * centre;
          c.lineWidth = strand === 0 ? 1.05 : .55;
          c.strokeStyle = index % 2 === 0 ? `rgba(18,174,255,${alpha.toFixed(3)})` : `rgba(38,118,247,${(alpha * .9).toFixed(3)})`;
          c.stroke();
        }
      }
    });

    // Soft, flowing rim filaments give the round silhouette without a solid skin.
    for (let strand = -2; strand <= 2; strand++) {
      c.beginPath();
      for (let step = 0; step <= 180; step++) {
        const u = step / 180 * Math.PI * 2, breath = 1 + .009 * Math.sin(u * 5 + t * .24 + strand * .19) + strand * .0035;
        const x = x0 + Math.cos(u) * radius * breath, y = y0 + Math.sin(u) * radius * breath;
        if (step === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.strokeStyle = strand % 2 === 0 ? "rgba(26,179,255,.40)" : "rgba(34,123,255,.32)"; c.lineWidth = strand === 0 ? .78 : .4; c.stroke();
    }
    // A trace of interior light.
    const core = c.createRadialGradient(x0 - radius * .08, y0 - radius * .04, 0, x0, y0, radius * .43);
    core.addColorStop(0, "rgba(179,233,255,.035)"); core.addColorStop(.65, "rgba(80,185,255,.015)"); core.addColorStop(1, "rgba(80,185,255,0)");
    c.fillStyle = core; c.beginPath(); c.arc(x0, y0, radius * .43, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 10; i++) { const a = i * golden + t * .026, ring = radius * (1.09 + i % 4 * .035); c.fillStyle = `rgba(78,170,255,${(.08 + i % 3 * .045).toFixed(2)})`; c.beginPath(); c.arc(x0 + Math.cos(a) * ring, y0 + Math.sin(a) * ring * .98, .4 + i % 3 * .12, 0, Math.PI * 2); c.fill(); }
    ball?.style.setProperty("--hki-sphere-float", quiet() ? "0px" : `${(Math.sin(t * .65) * 5).toFixed(2)}px`);
  }

  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; previous = 0; paintedAt = 0; }
  // About 30 fps, paused while hidden, off screen or when reduced motion is requested.
  function animate(now: number) {
    frame = 0;
    if (stopped || !visible || document.hidden || quiet()) return;
    if (now - paintedAt < 33) { frame = requestAnimationFrame(animate); return; }
    const delta = previous ? Math.min((now - previous) / 1000, .1) : 0;
    previous = now; paintedAt = now; time += delta; draw(time);
    frame = requestAnimationFrame(animate);
  }
  function sync() { stop(); if (stopped) return; if (quiet()) { draw(0); return; } if (visible && !document.hidden) frame = requestAnimationFrame(animate); }
  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width; height = box.height;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(quiet() ? 0 : time);
  }

  let intersection: IntersectionObserver | undefined, sizing: ResizeObserver | undefined;
  if ("IntersectionObserver" in window) { intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { rootMargin: "60px", threshold: 0 }); intersection.observe(canvas); } else visible = true;
  if ("ResizeObserver" in window) { sizing = new ResizeObserver(resize); sizing.observe(canvas); } else addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", sync); motion.addEventListener("change", sync);
  resize(); sync();

  return () => {
    stopped = true; stop();
    intersection?.disconnect(); sizing?.disconnect();
    removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", sync); motion.removeEventListener("change", sync);
  };
}
