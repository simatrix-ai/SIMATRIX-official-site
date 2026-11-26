/**
 * [INPUT]: 依赖 tools/public_content.py 生成的飞轮 SVG（螺旋、节点、阶段标签与计数）。
 * [OUTPUT]: 驱动 Loop 飞轮：光点沿螺旋逐圈加速、阶段点亮、满轮爆发与迭代计数。
 * [POS]: 能力页 Loop 的唯一运行时；离屏与后台暂停，减少动态时静止显示完整飞轮。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';
  // ---------- Loop 飞轮：光点沿螺旋由内向外，每圈更快；满三圈迸发冲击环，迭代数加一，从中心再来 ----------
  // 与 tools/public_content.py 的 FW_A / FW_SPAN / FW_TURNS 保持一致。
  const FLYWHEEL = { a: 64, span: 186, turns: 3, periods: [3.4, 2.4, 1.6] };
  function mountFlywheels() {
    document.querySelectorAll('[data-flywheel]').forEach(host => {
      if (host.dataset.fwReady) return;
      host.dataset.fwReady = '1';
      const lit = host.querySelector('.fw-lit'), comet = host.querySelector('.fw-comet'), wheel = host.querySelector('.fw-wheel');
      const stages = [...host.querySelectorAll('.fw-stage')], nodes = [...host.querySelectorAll('.fw-nodes circle')];
      const counter = host.querySelector('[data-fw-turn]');
      const end = Math.PI * 2 * FLYWHEEL.turns, b = FLYWHEEL.span / end;
      // 阿基米德螺旋的解析弧长，用路径实测总长校正折线误差。
      const arc = theta => { const u = (FLYWHEEL.a + b * theta) / b, u0 = FLYWHEEL.a / b; const f = x => x * Math.sqrt(1 + x * x) + Math.asinh(x); return b / 2 * (f(u) - f(u0)); };
      const total = lit.getTotalLength(), scale = total / arc(end);
      lit.style.strokeDasharray = `${total} ${total}`;
      let theta = 0, iteration = 1, spin = 0, last = 0, frame = 0, visible = false, stage = -1, emit = 0;
      const point = t => { const r = FLYWHEEL.a + b * t; return [r * Math.cos(t - Math.PI / 2), r * Math.sin(t - Math.PI / 2)]; };
      // 火花：光点越快甩出越多，沿径向飞散后熄灭。
      const sparkLayer = document.createElementNS(SVG, 'g'); sparkLayer.setAttribute('class', 'fw-sparks');
      comet.before(sparkLayer);
      const sparks = Array.from({ length: 36 }, () => { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('r', '2'); sparkLayer.append(c); return { c, life: 0, x: 0, y: 0, vx: 0, vy: 0 }; });
      function spark(dt, omega) {
        emit += dt * omega * 5.5;
        while (emit > 1) {
          emit -= 1;
          const s = sparks.find(p => p.life <= 0); if (!s) break;
          const [x, y] = point(theta), r = Math.hypot(x, y) || 1, tangent = theta - Math.PI / 2 + Math.PI / 2;
          const out = 40 + Math.random() * 90 * omega / 3, side = (Math.random() - .5) * 60;
          s.x = x; s.y = y; s.life = 1;
          s.vx = x / r * out - Math.cos(tangent) * side; s.vy = y / r * out - Math.sin(tangent) * side;
        }
        for (const s of sparks) {
          if (s.life <= 0) { if (s.c.style.opacity !== '0') s.c.style.opacity = '0'; continue; }
          s.life -= dt * 1.6; s.x += s.vx * dt; s.y += s.vy * dt;
          s.c.setAttribute('cx', s.x.toFixed(1)); s.c.setAttribute('cy', s.y.toFixed(1));
          s.c.style.opacity = Math.max(0, s.life).toFixed(2);
        }
      }
      function render() {
        lit.style.strokeDashoffset = String(total - arc(theta) * scale);
        const [x, y] = point(theta); comet.setAttribute('cx', x.toFixed(1)); comet.setAttribute('cy', y.toFixed(1));
        host.style.setProperty('--fw-angle', `${(theta * 57.2958 % 360).toFixed(1)}deg`);
        wheel.setAttribute('transform', `rotate(${spin.toFixed(2)})`);
        const now = Math.floor(((theta % (Math.PI * 2)) + Math.PI / 4) / (Math.PI / 2)) % 4;
        if (now !== stage) { stage = now; stages.forEach((s, i) => s.classList.toggle('is-on', i === stage)); }
        nodes.forEach(n => n.classList.toggle('is-on', Math.PI * 2 * +n.dataset.turn + +n.dataset.stage * Math.PI / 2 <= theta + .01));
        host.style.setProperty('--fw-turn', String(Math.min(FLYWHEEL.turns - 1, Math.floor(theta / (Math.PI * 2)))));
        counter.textContent = String((iteration - 1) * FLYWHEEL.turns + Math.min(FLYWHEEL.turns, Math.floor(theta / (Math.PI * 2)) + 1)).padStart(2, '0');
      }
      function tick(now) {
        const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
        const turn = Math.min(FLYWHEEL.turns - 1, Math.floor(theta / (Math.PI * 2)));
        const omega = Math.PI * 2 / FLYWHEEL.periods[turn];
        theta += omega * dt; spin += omega * dt * 9;
        spark(dt, omega);
        if (theta >= end) {
          theta = 0; iteration = iteration >= 33 ? 1 : iteration + 1;
          host.classList.remove('is-burst'); void host.offsetWidth; host.classList.add('is-burst');
        }
        render();
        frame = requestAnimationFrame(tick);
      }
      function sync() {
        const run = visible && !document.hidden && !reduce.matches;
        if (run && !frame) { last = 0; frame = requestAnimationFrame(tick); }
        if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
        if (reduce.matches) { theta = end - .001; render(); }
      }
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: .15 }).observe(host);
      document.addEventListener('visibilitychange', sync);
      reduce.addEventListener?.('change', sync);
      render(); sync();
    });
  }

  document.addEventListener('studio:navigate', () => requestAnimationFrame(mountFlywheels));
  document.addEventListener('studio:visibility', () => requestAnimationFrame(mountFlywheels));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFlywheels); else mountFlywheels();
})();
