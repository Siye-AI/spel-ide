// Startmeny, paus, slutskärm och inställningar.
// Lägen: 'start' (kameran åker runt i staden), 'playing', 'paused' och 'over'.
import { ID, SITE, SITES, chooseCity } from './site.js';
import { SERVER } from './net.js';
import { CHOICES, LOADOUT } from './arsenal.js';
import { AVATARS } from './parts.js';

const $ = (id) => document.getElementById(id);
const KEY = 'gamlastan.settings', RELOCK = 1300;       // webbläsaren vägrar låsa musen igen direkt efter Esc
const DEFAULTS = { ...LOADOUT, avatar: 'soldier', name: '', mode: 'team', difficulty: 'normal', quality: 'high', view: 'first', fullscreen: 'on', volume: 70, sensitivity: 100 };
const OPTIONS = { difficulty: ['easy', 'normal', 'hard'], quality: ['low', 'medium', 'high'], view: ['first', 'shoulder', 'far'], fullscreen: ['on', 'off'], mode: ['team', 'ffa'], avatar: AVATARS.map((a) => a.id), ...Object.fromEntries(Object.entries(CHOICES).map(([k, list]) => [k, list.map((d) => d.id)])) };
// Helskärm av eller på. Webbläsaren kan säga nej, då spelar man i fönstret som vanligt.
// I helskärm tar spelet hand om Esc självt (Chrome och Edge), så att Esc bara pausar och helskärmen stannar kvar.
export function fullscreen(on) {
  if (!on) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); return; }
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {});
}
const stats = (d) => (d.smoke ? `${d.max} grenades, lasts ${d.smoke} s` : d.fuse ? `${d.max} grenades, ${d.radius} m blast` : `${d.pellets ? `${d.pellets}×` : ''}${d.damage} damage, ${d.mag} ${d.mag === 1 ? 'shot' : 'shots'}`);

// Kameraåkningar bakom startmenyn: [från x, y, z, vridning, lutning], [till ...], vinklar i grader
const SHOTS = SITE.shots, SHOT_TIME = 11, FADE = 0.9;

export class Menu {
  constructor({ pictures, game, player, canvas, camera, setQuality }) {
    Object.assign(this, { game, player, canvas, camera, setQuality, state: 'start', unlockedAt: -1e9, time: 0 });
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.settings = { ...DEFAULTS };
    try {
      const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
      for (const k of Object.keys(OPTIONS)) if (OPTIONS[k].includes(saved[k])) this.settings[k] = saved[k];
      for (const [k, lo, hi] of [['volume', 0, 100], ['sensitivity', 20, 250]]) if (saved[k] >= lo && saved[k] <= hi) this.settings[k] = +saved[k];
      if (typeof saved.name === 'string') this.settings.name = saved.name.slice(0, 16);
    } catch { /* inget sparat */ }

    // En ny omgång börjar alltid med att man väljer vapen.
    $('play').onclick = () => (this.state === 'paused' ? this.play(false) : this.view('loadout'));
    $('restart').onclick = $('toLoadout').onclick = () => this.view('loadout');
    $('start').onclick = () => { game.goOffline(); this.play(true); };
    $('toOnline').onclick = () => this.view('online');
    $('join').onclick = () => this.join();
    game.net.onLost = () => { $('onlineNote').textContent = 'The connection to the server was lost.'; if (this.state === 'playing') document.exitPointerLock(); game.online = false; game.started = false; this.set('start'); this.view('online'); };
    this.cards(pictures);
    $('quit').onclick = () => { game.leave(); this.set('start'); fullscreen(false); };      // först när man lämnar syns resten av webbläsaren
    $('toCities').onclick = () => this.view('cities');
    for (const [id, c] of Object.entries(SITES)) {
      const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('small');
      n.textContent = c.label ?? c.name; t.textContent = c.sights; b.append(n, t);
      if (id === ID) b.setAttribute('aria-current', 'true');
      b.onclick = () => { if (id === ID) return this.view('main'); t.textContent = 'Loading …'; chooseCity(id); };
      $('cities').append(b);
    }
    $('toHelp').onclick = () => this.view('help');
    $('toSettings').onclick = () => this.view('settings');
    for (const b of document.querySelectorAll('.back')) b.onclick = () => this.view('main');
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (this.state === 'playing') document.exitPointerLock();          // Esc pausar, helskärmen ligger kvar
      else this.view('main');
    });
    // Helskärm vid första klicket i menyn. Inte på knappar som startar spelet: där behövs klicket för att fånga musen.
    document.addEventListener('pointerdown', (e) => {
      if (this.settings.fullscreen !== 'on' || document.fullscreenElement || this.state === 'playing') return;
      if (e.target.closest?.('#start, #restart, #join') || (e.target.closest?.('#play') && this.state === 'paused')) return;
      fullscreen(true);
    }, true);

    const forms = [$('settings'), $('loadout'), $('online')], field = (k) => forms.map((f) => f.elements[k]).find(Boolean);
    for (const [k, v] of Object.entries(this.settings)) field(k).value = v;
    const changed = () => {
      for (const k of Object.keys(OPTIONS)) this.settings[k] = field(k).value;
      for (const k of ['volume', 'sensitivity']) this.settings[k] = +field(k).value;
      this.settings.name = field('name').value.slice(0, 16);
      this.apply();
      try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* sparas inte i privat läge */ }
    };
    for (const f of forms) { f.oninput = changed; f.onsubmit = (e) => e.preventDefault(); }

    document.addEventListener('pointerlockchange', () => this.lockChanged());
    game.onView = (v) => { this.settings.view = v; field('view').value = v; changed(); };
    // När man dör: först en stor KILLED-skylt med antal kills, sedan menyn.
    game.onDeath = () => {
      player.active = false; $('deathkills').textContent = `${game.kills} ${game.kills === 1 ? 'kill' : 'kills'}`; document.body.classList.add('dead');
      this.dying = setTimeout(() => { this.set('over'); document.exitPointerLock(); }, 2600);
    };
    this.apply(); this.set('start');
  }

  cards(pictures) {                                    // ett kort per vapen och granat
    for (const [slot, list] of Object.entries({ ...CHOICES, avatar: AVATARS })) for (const d of list) {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'), n = document.createElement('b'), t = document.createElement('small'), u = document.createElement('small');
      i.type = 'radio'; i.name = slot; i.value = d.id; n.textContent = d.name; t.textContent = d.text; u.textContent = slot === 'avatar' ? '' : stats(d);
      s.append(pictures[d.id], n, t, u); l.append(i, s); $(`pick-${slot}`).append(l);
    }
  }

  apply() {
    const s = this.settings;
    for (const k of Object.keys(CHOICES)) this.game.loadout[k] = s[k];
    this.game.difficulty = s.difficulty; this.game.view = s.view; this.game.setAvatar(s.avatar); this.player.sensitivity = s.sensitivity / 100; this.game.sound.setVolume(s.volume / 100);
    $('volumeOut').textContent = `${s.volume}%`; $('sensitivityOut').textContent = `${s.sensitivity}%`;
    if (this.quality !== s.quality) { this.quality = s.quality; this.setQuality(s.quality); }
  }

  // Gå med i en match på nätet: samma stad och samma läge spelar tillsammans.
  async join() {
    const { game, settings: s } = this, note = $('onlineNote');
    if (game.online) return this.play(true);
    if (!s.name.trim()) { note.textContent = 'Write a name first.'; $('online').elements.name.focus(); return; }
    note.textContent = 'Connecting …'; $('join').disabled = true;
    const slow = setTimeout(() => { note.textContent = 'Waking up the server. The first time can take up to a minute …'; }, 3000);
    try {
      await game.goOnline({ room: ID, mode: s.mode, name: s.name.trim(), avatar: s.avatar });
      note.textContent = 'Connected. Click Join again if the game does not start.'; $('join').textContent = 'Start';
      await this.play(true);
    } catch (e) { note.textContent = e.message; }
    clearTimeout(slow); $('join').disabled = false;
  }

  async play(fresh) {
    if (this.waiting) return;
    this.waiting = true; this.fresh = fresh;
    const wait = this.unlockedAt + RELOCK - performance.now();
    if (wait > 0) { $('note').textContent = 'Starting …'; await new Promise((r) => setTimeout(r, wait)); }
    $('note').textContent = '';
    try { await this.canvas.requestPointerLock(); } catch { $('note').textContent = 'The browser did not capture the mouse. Click again.'; }
    this.waiting = false;
  }

  lockChanged() {
    const on = document.pointerLockElement === this.canvas, { game, player } = this;
    player.release(); game.mouse.fire = game.mouse.aim = game.mouse.click = false;
    if (on) {
      game.sound.unlock();
      if (this.fresh || !game.started || (game.over && !game.online)) game.reset();
      this.fresh = false; player.active = true; this.set('playing');
    } else {
      this.unlockedAt = performance.now(); player.active = false;
      if (this.state === 'playing') this.set(game.over ? 'over' : 'paused');
    }
  }

  set(state) {
    const { game } = this; this.state = state; this.time = 0; clearTimeout(this.dying); document.body.classList.remove('dead');
    document.body.classList.toggle('playing', state === 'playing'); document.body.dataset.state = state;
    $('title').textContent = { paused: 'Paused', over: 'Killed' }[state] ?? SITE.name; $('title').classList.toggle('killed', state === 'over');
    $('tally').hidden = state !== 'over'; $('tallyn').textContent = game.kills; $('tallyw').textContent = game.kills === 1 ? 'kill' : 'kills';
    $('play').textContent = { paused: 'Resume', over: 'Play again' }[state] ?? 'Play';
    $('restart').hidden = state !== 'paused' || game.online; if (!game.online) $('join').textContent = 'Join'; $('quit').hidden = state === 'start'; $('toCities').hidden = $('toLoadout').hidden = state === 'paused'; $('veil').style.opacity = 0;
    $('result').textContent = game.online && state === 'paused' ? 'You are still in the match. Others can shoot you.' : state === 'over' ? `Wave ${game.wave}, ${game.kills} ${game.kills === 1 ? 'enemy' : 'enemies'} down, ${game.score} points. ${game.record ? 'New best score!' : `Best score: ${game.best}.`}`
      : state === 'paused' ? `Wave ${Math.max(1, game.wave)}, ${game.score} points.` : game.best ? `Best score: ${game.best}` : SITE.line;
    if (state !== 'playing') this.view('main');
  }

  view(name) {
    for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== `view-${name}`;
    if (this.state !== 'playing') (name === 'loadout' ? $('start') : document.querySelector(`#view-${name} button`))?.focus({ preventScroll: true });
  }

  // Långsamma kameraåkningar så länge startmenyn visas.
  update(dt) {
    if (this.state !== 'start') return;
    this.time += dt;
    const n = this.still ? 0 : Math.floor(this.time / SHOT_TIME), t = this.still ? 0 : this.time % SHOT_TIME, [a, b] = SHOTS[n % SHOTS.length];
    const [x, y, z, yaw, pitch] = a.map((v, i) => v + (b[i] - v) * t / SHOT_TIME), k = Math.PI / 180, cam = this.camera;
    cam.position.set(x, y, z); cam.rotation.set(pitch * k, yaw * k, 0);
    if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
    if (!this.still) $('veil').style.opacity = Math.max(0, n || t > FADE ? 1 - t / FADE : 0, 1 - (SHOT_TIME - t) / FADE);
  }
}
