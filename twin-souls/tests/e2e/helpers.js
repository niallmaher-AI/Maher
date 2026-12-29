/** What every run through the game uses, on top of driver.js. Loaded into the page. */
(() => {
  // How each kind of fight is played.
  const can = (ids, id) => ids.includes(id);
  window.P = {
    // Breaks a heavy attack if it can, as the game advises, and otherwise defends against it.
    plain: (c, ids) => {
      const power = ['umbra_strike', 'umbra_whisper'].find((id) => can(ids, id)), open = c.enemies.findIndex((e, i) => c.canBreak(i) && !e.braced);
      if (c.player.stats.health < 45 && can(ids, 'potion')) return 'potion';
      if (open >= 0 && power) { document.querySelectorAll('.combat .foe')[open].click(); return power; }
      return P.steady(c, ids);
    },
    steady: (c, ids) => c.enemies.some((e) => e.health > 0 && e.intent.heavy) ? 'defend' : can(ids, 'umbra_strike') ? 'umbra_strike' : can(ids, 'solara_whisper') ? 'solara_whisper' : 'attack',
    merciful: (c, ids) => ['keepsake', 'umbra_whisper', 'solara_whisper', 'appeal'].find((id) => can(ids, id) && !(id === 'umbra_whisper' && c.enemies[0].health < 36)) ?? (c.player.stats.health < 35 && can(ids, 'potion') ? 'potion' : 'defend'),
    ruthless: () => 'attack',
    vigil: (c, ids) => c.enemies[0].intent.heavy && can(ids, 'solara_shield') ? 'solara_shield' : c.player.stats.health < 65 && can(ids, 'solara_heal') ? 'solara_heal' : 'defend',
    wrath: (c, ids) => c.enemies[0].intent.heavy ? (can(ids, 'umbra_dash') ? 'umbra_dash' : 'defend') : can(ids, 'umbra_strike') ? 'umbra_strike' : 'attack',
    unity: (c, ids) => {
      const s = c.rule.status(c), heavy = c.enemies[0].intent.heavy;
      if (heavy && !s.startsWith('Exposed') && can(ids, 'solara_shield')) return 'solara_shield';
      if (c.player.stats.health < 45) return can(ids, 'solara_heal') ? 'solara_heal' : can(ids, 'potion') ? 'potion' : 'defend';
      if (s.startsWith('The Sun') || s.startsWith('Exposed')) return can(ids, 'umbra_strike') ? 'umbra_strike' : s.startsWith('The Sun') ? 'defend' : 'attack';
      return heavy || c.player.energy.current < 45 ? 'defend' : 'attack';
    },
  };
  /** Goes somewhere on foot, dealing with any patrol met on the way. */
  window.go = async (x, y, z, near) => { for (let i = 0; i < 8; i++) { const r = await D.walk(x, y, z, near); if (r === 'combat' || r === 'dialogue') { if (r === 'dialogue') await D.talk(); if (game.state.mode === 'combat') await settle('plain'); if (game.state.mode === 'explore') continue; } return r; } return 'gave up'; };
  /** Finishes a fight, accepting another attempt if Kael falls. */
  window.settle = async (policy) => { let last, falls = 0; while (game.stats.attributePoints) game.stats.spendPoint(game.stats.attributePoints % 2 ? 'might' : 'vigour'); /* As a player would. */ for (let i = 0; i < 400; i++) { if (game.state.mode === 'combat') last = await D.fight(P[policy]); const again = document.querySelector('.menu.on.defeat button'); if (again) { falls++; again.click(); await D.real(0); } if (game.state.mode === 'explore') break; if (document.querySelector('.dialogue.on button')) await D.talk(); await D.advance(0.1); } return { ...last, falls }; };
  window.act = async (id, answers) => { const i = D.find(id); const w = await go(...i.at, (i.radius ?? 2) * 0.58); return w === 'arrived' ? D.use(id, answers) : `${id}: ${w}`; };
  /** Holds W in one direction until `done` says so: up a ladder, over a bridge. */
  window.climb = async (x, y, z, yaw, done) => { const p = game.player; p.place(x, y, z, yaw); game.camera.yaw = yaw; D.key('keydown', 'KeyW'); for (let i = 0; i < 420 && !done(p); i++) await D.advance(1 / 30); D.key('keyup', 'KeyW'); await D.advance(0.2); return done(p); };
  window.meet = async (id, answers) => { const q = game.story.people.find((p) => p.id === id); if (!q) return `${id} is not here`; let w; for (let i = 0; i < 4; i++) { w = await go(q.actor.x, q.actor.y, q.actor.z, 1.3); if (q.actor.distanceTo(game.player.x, game.player.z) < 1.9) break; } /* People move about. */ if (w !== 'arrived') return `${id}: ${w}`; game.player.place(game.player.x, game.player.y, game.player.z, Math.atan2(q.actor.x - game.player.x, q.actor.z - game.player.z)); await D.advance(0.1); await D.press('KeyE'); if (game.state.mode !== 'dialogue') return `${id}: no conversation`; await D.talk(answers); return 'ok'; };
  /** Opens the page of one chapter, from the first page of the menu. */
  window.chapter = async (word) => { const r = await click('Load saved game'); return r === 'ok' ? click(`Chapter ${word}`) : r; };
  window.click = async (text) => { const b = [...document.querySelectorAll('.menu.on button')].find((x) => x.innerText.includes(text)); if (!b || b.disabled) return `no button ${text}`; b.click(); await D.real(0); await D.advance(0.1); return 'ok'; };
})();
