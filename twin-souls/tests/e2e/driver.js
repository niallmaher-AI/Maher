/**
 * Runs inside the page (opened with ?debug). It plays the game the way a person does, by holding keys, clicking buttons
 * and walking on foot, but steps the game clock itself so that a slow test computer can play an hour in a few minutes.
 */
(() => {
  const g = window.game; g.engine.stopRenderLoop();
  const real = (ms) => new Promise((r) => setTimeout(r, ms));
  const key = (type, code, k = code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: k, bubbles: true }));
  const D = window.D = {
    log: [], g, key, real,
    tap(code, k) { key('keydown', code, k); key('keyup', code, k); },
    /** How this player times blows: 'perfect', 'good' or 'none'. Pressed with the real key, as the ring closes. */
    timing: 'good', presses: 0,
    react(dt) { const r = g.combatUI.ring.remaining; if (r === null || !g.combatUI.onPress || D.timing === 'none') return; if (r - (D.timing === 'good' ? 0.12 : 0) <= dt / 2) { D.presses++; D.tap('Space'); } },
    async advance(seconds, dt = 1 / 30) { for (let t = 0; t < seconds; t += dt) { g.update(dt); D.react(dt); for (let i = 0; i < 6; i++) await null; } },
    async press(code, k) { D.tap(code, k); await D.advance(1 / 30); await real(0); },
    pos() { const p = g.player; return [p.x, p.y, p.z].map((v) => Math.round(v * 100) / 100); },

    /** Finds a walkable route on a half-metre grid, using the same collision questions the player controller asks. */
    route(tx, ty, tz, near = 0.8) {
      const c = g.world.collision, p = g.player, S = 0.5, open = [[0, Math.round(p.x / S), Math.round(p.z / S), p.y, null, 0]], seen = new Map(); let best = null, n = 0;
      const push = (node) => { let i = open.length; open.push(node); while (i > 0) { const q = (i - 1) >> 1; if (open[q][0] <= node[0]) break; open[i] = open[q]; i = q; } open[i] = node; };
      const pop = () => { const top = open[0], last = open.pop(); if (open.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= open.length) break; if (k + 1 < open.length && open[k + 1][0] < open[k][0]) k++; if (open[k][0] >= last[0]) break; open[i] = open[k]; i = k; } open[i] = last; } return top; };
      while (open.length && n++ < 120000) {
        const cur = pop(), [, ix, iz, y, , cost] = cur, id = `${ix},${iz},${Math.round(y)}`; if (seen.has(id)) continue; seen.set(id, 1);
        const d = Math.hypot(ix * S - tx, iz * S - tz); if (d < near && Math.abs(y - ty) < 1.6) { best = cur; break; }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          let py = y, ok = true;
          for (const k of [0.5, 1]) { const x = (ix + dx * k) * S, z = (iz + dz * k) * S, gy = c.groundAt(x, z, py, 0.5); if (Math.abs(gy - py) > 0.42 || c.push(x, z, gy, 0.36).hit) { ok = false; break; } py = gy; }
          if (!ok) continue; const nc = cost + Math.hypot(dx, dz) * S; push([nc + Math.hypot((ix + dx) * S - tx, (iz + dz) * S - tz) * 1.05 + Math.abs(py - ty) * 0.5, ix + dx, iz + dz, py, cur, nc]);
        }
      }
      if (!best) return null; const path = []; for (let q = best; q; q = q[4]) path.push([q[1] * S, q[2] * S]); return path.reverse();
    },
    /** Walks there with W held, steering with the camera. Stops early if the game changes mode (a scene, a fight). */
    async walk(tx, ty, tz, near = 0.8, sprint = true, tries = 4) {
      const path = D.route(tx, ty, tz, near) ?? D.route(tx, ty, tz, near * 1.6); if (!path) return 'no route';
      let i = 0, stuck = 0, last = [g.player.x, g.player.z]; key('keydown', 'KeyW'); if (sprint) key('keydown', 'ShiftLeft');
      let result = 'arrived';
      for (let n = 0; n < 9000; n++) {
        const p = g.player; while (i < path.length - 1 && Math.hypot(path[i][0] - p.x, path[i][1] - p.z) < 0.45) i++;
        const [x, z] = path[i]; if (i === path.length - 1 && Math.hypot(x - p.x, z - p.z) < 0.35) break;
        g.camera.yaw = Math.atan2(x - p.x, z - p.z); g.update(1 / 30); await null; await null;
        if (g.state.mode !== 'explore') { result = g.state.mode; break; }
        if (n % 30 === 29) { if (Math.hypot(p.x - last[0], p.z - last[1]) < 0.3) stuck++; last = [p.x, p.z]; if (stuck > 1) { result = 'stuck'; break; } }
      }
      key('keyup', 'KeyW'); key('keyup', 'ShiftLeft');
      if (result === 'stuck' && tries > 0) return D.walk(tx, ty, tz, near, false, tries - 1);
      return result;
    },
    text() { return document.querySelector('.dialogue.on .box')?.innerText ?? document.querySelector('.paper-wrap.on')?.innerText ?? ''; },
    /** Answers conversations until control returns. `answers` are words to look for in the choices, in order of preference. */
    async talk(answers = []) {
      const said = new Set();
      for (let n = 0; n < 200; n++) {
        if (g.state.mode === 'explore' || g.state.mode === 'combat' && g.stage.current) return;
        const buttons = [...document.querySelectorAll('.dialogue.on .choices button, .paper-wrap.on button')];
        if (!buttons.length) { await D.advance(0.2); if (document.querySelector('.menu.on')) return; continue; }
        await real(125); let pick = buttons[buttons.length - 1]; for (const a of answers) { const hit = buttons.find((b) => !said.has(b.innerText) && b.innerText.toLowerCase().includes(a.toLowerCase())); if (hit) { pick = hit; break; } }
        if (buttons.length > 1) said.add(pick.innerText);
        const line = D.text().slice(0, 90).replace(/\n/g, ' | '); D.log.push(line + (buttons.length > 1 ? ' >> ' + pick.innerText.slice(2, 60) : '')); pick.click(); await D.answered?.(pick); await real(0); await D.advance(0.05);
      }
      throw new Error('conversation never ended: ' + D.text());
    },
    /** Plays a fight by clicking buttons. policy(combat, available ids) returns an action id. */
    async fight(policy) {
      let turns = 0; const used = new Set();
      while (g.state.mode === 'combat' && turns < 60) {
        const paper = document.querySelector('.paper-wrap.on button'); if (paper) { await real(125); paper.click(); await real(0); continue; } // The timing lesson
        const acts = document.querySelectorAll('.combat.on .actions:not(.waiting) button');
        if (!acts.length || !g.stage.current) { await D.advance(0.1); continue; }
        const c = g.stage.current, ids = c.actions().filter((a) => !a.blocked).map((a) => a.id), id = policy(c, ids); used.add(id);
        document.querySelector(`.combat .actions button[data-action="${id}"]`).click(); turns++; await real(0); await D.advance(0.1);
      }
      return { turns, used: [...used], health: g.stats.health };
    },
    /** Walks to an interaction, checks that its prompt is offered, and uses it. */
    async use(id, answers) {
      const i = D.find(id); const w = await D.walk(...i.at, (i.radius ?? 2) * 0.58); if (w !== 'arrived') return `${id}: ${w}`;
      g.player.place(g.player.x, g.player.y, g.player.z, Math.atan2(i.at[0] - g.player.x, i.at[2] - g.player.z)); await D.advance(0.1);
      const prompt = document.querySelector('.prompt.on')?.innerText ?? ''; if (!prompt.includes(i.prompt)) return `${id}: prompt was "${prompt}"`;
      await D.press('KeyE'); await D.advance(0.05); if (g.state.mode === 'dialogue') await D.talk(answers); return 'ok';
    },
    async useMirror(i) { const r = await D.use(`mirror_${i}`); await D.advance(0.1); return r; },
    find: (id) => g.story.interactions.find((i) => i.id === id) ?? window.interactions.find((i) => i.id === id),
    render() { g.camera.update(0.001, g.player.x, g.player.y, g.player.z); g.scene.render(); },
  };
})();
