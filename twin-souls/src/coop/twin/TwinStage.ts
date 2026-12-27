/**
 * Plays a fight for two. The rules run on both sides with the same dice, so both see the same fight. Only two things travel:
 * what each has chosen, and how well each has timed a press.
 */
import type { CombatManager } from '../../combat/CombatManager';
import { CombatStage, type FightOptions } from '../../combat/CombatStage';
import type { CombatEvent, Outcome } from '../../combat/CombatTurn';
import type { EncounterRule } from '../../combat/EncounterRules';
import { chooseGround, type Point } from '../../combat/Staging';
import type { TimingResult } from '../../combat/Timing';
import type { Grade } from '../../data/balance';
import type { Actor } from '../../world/Actor';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../../world/Materials';
import { dice } from './Agreement';
import { NAMES, pact, wire } from './link';
import type { Who } from './Messages';
import { DUO, TwinCombat, type Choice, type TwinEvent } from './TwinCombat';
import type { TwinCombatUI } from './TwinCombatUI';
import type { TwinGame } from './TwinGame';

export class TwinStage extends CombatStage {
  private get twin(): TwinGame { return this.game as TwinGame; }
  private get ui(): TwinCombatUI { return this.game.combatUI as TwinCombatUI; }
  private practising = false;
  private wantTwin: ((c: Choice) => void) | null = null;
  private fight = 0;

  override async run(o: FightOptions): Promise<Outcome> {
    const g = this.twin, { ui } = this, { seed } = await pact.meet('both', `fight ${o.enemies.join()}`, 0), random = dice(seed), id = ++this.fight;
    const combat = new TwinCombat(o.enemies, [{ name: NAMES[0], sword: 'solara', player: g.heroes[0] }, { name: NAMES[1], sword: 'umbra', player: g.heroes[1] }], o.enemies[0] === 'first_king' && o.rule ? withANameSaid(o.rule) : o.rule, random, o.ally ?? undefined, () => wire.room.difficulty);
    for (const w of [0, 1] as Who[]) if (g.heroes[w].stats.health <= 0) g.heroes[w].stats.heal(1); // Nobody begins on the ground.
    this.current = combat; this.wards = { sun: true, moon: true }; g.state.mode = 'combat'; g.walkers.forEach((p) => p.stop()); g.hud.setPrompt(null); g.audio.play('encounter');
    g.wear(0); await this.takePositions(o.actors, o); ui.begin(combat); if (o.enemies.includes('guardian')) ui.setWards(this.wards);
    await this.teach();
    while (combat.outcome === 'ongoing') {
      const { chosen, first } = await this.chooseBoth(combat); const turn = combat.playRound(chosen, first);
      for (let step = turn.next(); !step.done;) step = turn.next(await this.replay(step.value, o.actors, combat));
      if (id !== this.fight) return new Promise(() => {}); // The game has been loaded again.
    }
    await g.clock.wait(0.7);
    const friend = g.story.companion; if (friend) { friend.model.clear(); friend.model.guard = false; friend.model.drawWeapons(false); }
    ui.end(); g.wear(0); for (const m of g.figures) { m.clear(); m.guard = false; m.drawWeapons(false); } g.camera.frame(null); this.effects.end();
    // Whoever was down when it was won gets up again, but not quite well.
    if (combat.outcome !== 'defeat') g.heroes.forEach(({ stats }, w) => { if (combat.down[w] || stats.health <= 0) stats.heal(Math.max(1, Math.round(stats.maxHealth * DUO.afterwards)) - stats.health); });
    this.current = null; return combat.outcome;
  }

  private async chooseBoth(combat: TwinCombat): Promise<{ chosen: [Choice | null, Choice | null]; first: Who }> {
    const { ui } = this, ballot = pact.ask('both', `round ${combat.round}`), other = wire.slot ? 0 : 1; let mine: Choice | null = null;
    ui.offer((c) => { mine = c; ballot.vote(c); }, (c) => { this.twin.tellFriend({ k: 'want', round: combat.round, c }); this.hoped = c; });
    ballot.onVote = () => { const c = ballot.votes[other] as Choice | null | undefined; if (c === undefined) return; ui.friendChose(c); if (c && this.hoped && c.action === this.hoped.action) { this.hoped = null; ballot.vote(c); } };
    this.hoped = null; this.wantTwin = (c) => { if (mine !== c) ui.friendChose(c, true); }; if (ballot.votes[other] !== undefined) ballot.onVote();
    const r = await ballot.done; this.wantTwin = null; ui.chosen(); return { chosen: r.values as [Choice | null, Choice | null], first: r.first };
  }
  private hoped: Choice | null = null;
  /** The friend asks for something that takes both, although this player has already chosen. */
  asked(round: number, c: Choice): void { if (this.current?.round === round) this.wantTwin?.(c); }

  // --- Where everybody stands ------------------------------------------------------

  protected override async takePositions(actors: Actor[], o: FightOptions): Promise<void> {
    const g = this.twin, [kael, umbra] = g.walkers, big = Math.max(...actors.map((a) => a.model.height)) > 2.6, n = actors.length, middle: Point = { x: actors.reduce((s, a) => s + a.x / n, 0), z: actors.reduce((s, a) => s + a.z / n, 0) };
    const ground = chooseGround(g.world.collision, kael, o.entrance === 'leap' ? middle : actors[0], actors.length, big, o.ideal), { forward: f, angle, camera } = ground, right = -camera.side * 1.75;
    const to = g.world.collision.push(ground.kael.x + f.z * right - f.x * 0.15, ground.kael.z - f.x * right - f.z * 0.15, kael.y, 0.4), from = { x: umbra.x, y: umbra.y, z: umbra.z, yaw: umbra.yaw }, turn = Math.atan2(Math.sin(angle - from.yaw), Math.cos(angle - from.yaw));
    g.figures[1].drawWeapons(true); g.figures[1].guard = true; this.shoulder = 3.3;
    await Promise.all([super.takePositions(actors, o), g.clock.tween(0.8, (k) => umbra.place(from.x + (to.x - from.x) * k, from.y + (kael.y - from.y) * k, from.z + (to.z - from.z) * k, from.yaw + turn * k))]);
  }

  /** Beside two heroes an enemy goes round on the outside, past the one it is after. */
  protected override spotFor(i: number, combat: CombatManager): Point {
    const { tactic, target } = combat.enemies[i]; if (tactic?.kind !== 'flank' || tactic.spoiled) return super.spotFor(i, combat);
    const home = this.places[i], hero = this.twin.walkers[target ? 1 : 0], f = this.forward, c = this.game.world.collision, side = target ? -this.camera : this.camera, [ahead, across] = target ? [1.25, 2.2] : [1.5, 2.9];
    const wish = { x: hero.x + f.x * ahead + f.z * across * side, z: hero.z + f.z * ahead - f.x * across * side };
    return !c.push(wish.x, wish.z, hero.y, 0.45).hit && Math.abs(c.groundAt(wish.x, wish.z, hero.y, 0.6) - hero.y) < 0.5 && c.ray(home.x, hero.y + 1, home.z, wish.x, hero.y + 1, wish.z) === 1 ? wish : home;
  }

  // --- Showing it -------------------------------------------------------------------

  private async replay(e: TwinEvent, actors: Actor[], combat: TwinCombat): Promise<Grade | undefined> {
    const g = this.twin, { ui } = this, who = e.who ?? 0; ui.who = who; g.wear(who);
    switch (e.t) {
      case 'down': g.kael.clear(); g.kael.play('fall'); this.float(g.player, 1.6, 'Down', 'hurt'); ui.setHealth(0); await g.clock.wait(0.7); return;
      case 'up': g.kael.clear(); g.kael.guard = true; ui.setHealth(e.health); g.audio.play('heal'); this.float(g.player, 1.8, 'Up again', 'heal'); g.world.atmosphere.burst(g.player.x, g.player.y + 1, g.player.z, who ? UMBRA_COLOUR : SOLARA_COLOUR, 50, true); await g.clock.wait(0.5); return;
      case 'opening': { const a = actors[e.enemy]; this.float(a, a.model.height * 1.15, 'An opening', 'perfect timing'); g.audio.play('perfect'); await g.clock.wait(0.35); return; }
      case 'bond': ui.setBond(e.value); return;
      case 'intents': { for (const w of [0, 1] as Who[]) if (!combat.down[w]) { g.figures[w].clear(); } g.wear(combat.down[0] ? 1 : 0); await super.play(e, actors, combat as unknown as CombatManager); return; }
      case 'end': g.wear(0); await super.play(e, actors, combat as unknown as CombatManager); return;
      default: return super.play(e as CombatEvent, actors, combat as unknown as CombatManager);
    }
  }

  /** Only the one it is about presses. The other sees the same blow, and waits to hear how it went. */
  protected override async timed(kind: 'strike' | 'guard', where: () => { x: number; y: number }, lead: number, blowSeconds: number, blow: () => Promise<void>, onPress: () => void = () => {}): Promise<TimingResult> {
    if (this.practising) return super.timed(kind, where, lead, blowSeconds, blow, onPress);
    const g = this.twin, ballot = pact.ask('any', `press ${kind}`);
    if (g.worn === wire.slot) { const r = await super.timed(kind, where, lead, blowSeconds, blow, onPress); ballot.vote(r); return (await ballot.done).values[0] as TimingResult; }
    await g.clock.wait(Math.max(0, lead - blowSeconds)); await blow(); const r = (await ballot.done).values[0] as TimingResult; if (kind === 'guard' && r.grade !== 'ordinary') onPress(); return r;
  }

  protected override async teach(): Promise<void> {
    const g = this.twin; if (g.state.has('timing_taught')) return;
    // Both learn it, each at their own keyboard. Whoever has the timing done for them has nothing to practise.
    g.wear(wire.slot); this.practising = true; g.alone = true;
    try { if (g.settings.timingHelp !== 'auto') await super.teach(); } finally { this.practising = false; g.alone = false; }
    g.state.data.flags.timing_taught = true; g.wear(0); g.waitFor(true); await pact.meet('both', 'practised', 0); g.waitFor(false);
    if (!g.state.has('told_two')) { g.state.data.flags.told_two = true; await g.dialogueUI.read('Fighting side by side', `You both choose, and then you both act. Each enemy shows whom it will strike.\n\nIf one of you falls, the other can help them up. Only if both fall is the fight lost.\n\nBlock a heavy blow perfectly, and you make an opening: the next strike by your friend goes straight through it. Two strikes on the same enemy in one round do more than two on different ones.\n\nGood timing fills the bar called Together. When it is full, both of you can choose Twin Strike.`); }
    
  }
  /** The fight belongs to a game that has been left. */
  drop(): void { this.fight++; this.current = null; this.wantTwin = null; }
}

/** Two are strong enough to beat the First King without ever saying a name. That would leave the point of the fight out, so he stands until they have said one. */
function withANameSaid(rule: EncounterRule): EncounterRule {
  let said = false; const { perform, modifyDamage, endOfRound } = rule;
  return {
    ...rule,
    perform: (c, action, target) => { const done = perform?.(c, action, target) ?? false; if (action === 'name' && done) said = true; return done; },
    modifyDamage: (c, target, damage, kind) => { const n = modifyDamage?.(c, target, damage, kind) ?? damage; return said ? n : Math.min(n, Math.max(0, c.enemies[0].health - 1)); },
    endOfRound: (c) => { endOfRound?.(c); if (!said && c.enemies[0].health <= 1) c.say('He ought to have fallen. Behind him somebody is holding him up. Say a name.'); },
  };
}
