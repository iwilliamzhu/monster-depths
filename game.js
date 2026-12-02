'use strict';

// ============================================================
// CONSTANTS
// ============================================================
const LOGICAL_W = 480, LOGICAL_H = 320;
const TILE_SIZE = 24;
const TILE = { VOID: 0, FLOOR: 1, WALL: 2, DOOR: 3, EXIT: 4, SHOP_TILE: 5, REST_TILE: 6 };
const AUTO_ATTACK_DELAY = 160;   // ms stopped before firing
const INV_FRAMES = 800;          // ms of invincibility after hit
const MP_REGEN_RATE = 5;         // MP per second
const FLOORS_TOTAL = 5;

// ============================================================
// CLASSES
// ============================================================
const CLASSES = {
  warrior: { name: 'Warrior', emoji: '⚔️', color: '#c0a060', hp: 120, mp: 40,  atk: 15, def: 10, spd: 8,  crit: 0.08 },
  mage:    { name: 'Mage',    emoji: '🔮', color: '#8060ff', hp: 70,  mp: 100, atk: 22, def: 4,  spd: 10, crit: 0.12 },
  rogue:   { name: 'Rogue',   emoji: '🗡️', color: '#40c060', hp: 90,  mp: 60,  atk: 18, def: 6,  spd: 16, crit: 0.20 },
};

// ============================================================
// SKILLS
// ============================================================
const SKILLS_DEF = {
  warrior: [
    { name: 'Shield Bash', mpCost: 8,  cooldownMax: 3000,  emoji: '🛡',
      activate(G) {
        const p = G.player;
        const dx = p.facing.x, dy = p.facing.y;
        p.dashing = { vx: dx * 200, vy: dy * 200, duration: 180, timer: 0 };
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          if (dist(p.x, p.y, m.x, m.y) < 50) {
            const dmg = Math.floor(p.atk * 1.2);
            monsterTakeDamage(G, m, dmg);
            addEffect(m, { type: 'stun', value: 0, remainingMs: 1500 });
          }
        });
        screenShake(G, 200, 3);
      }
    },
    { name: 'Berserker', mpCost: 12, cooldownMax: 8000, emoji: '💢',
      activate(G) {
        addEffect(G.player, { type: 'atkBuff', value: 0.5, remainingMs: 4000 });
        addEffect(G.player, { type: 'spdBuff', value: 0.5, remainingMs: 4000 });
        spawnDamageNumber(G, G.player.x, G.player.y - 10, 'BERSERK!', '#ff4400');
      }
    },
    { name: 'War Cry', mpCost: 15, cooldownMax: 10000, emoji: '📣',
      activate(G) {
        const p = G.player;
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          const d = dist(p.x, p.y, m.x, m.y);
          if (d < 120) {
            const dmg = Math.floor(p.atk * 0.8);
            monsterTakeDamage(G, m, dmg);
            const angle = Math.atan2(m.y - p.y, m.x - p.x);
            m.vx += Math.cos(angle) * 120;
            m.vy += Math.sin(angle) * 120;
          }
        });
        G.world.shockwaves = G.world.shockwaves || [];
        G.world.shockwaves.push({ x: p.x, y: p.y, r: 10, maxR: 120, alpha: 1 });
        screenShake(G, 300, 4);
      }
    },
  ],
  mage: [
    { name: 'Fireball', mpCost: 15, cooldownMax: 4000, emoji: '🔥',
      activate(G) {
        const p = G.player;
        const target = nearestMonster(G);
        if (!target) return;
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        fireProjectile(G, {
          x: p.x, y: p.y,
          vx: Math.cos(angle) * 220, vy: Math.sin(angle) * 220,
          r: 10, damage: Math.floor(p.atk * 2),
          owner: 'player', color: '#ff6600', glowColor: '#ff9900',
          piercing: true, lifetime: 2000,
          onHitEffects: [{ type: 'burn', value: 4, remainingMs: 3000 }],
        });
      }
    },
    { name: 'Ice Lance', mpCost: 12, cooldownMax: 3000, emoji: '❄️',
      activate(G) {
        const p = G.player;
        const target = nearestMonster(G);
        if (!target) return;
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        fireProjectile(G, {
          x: p.x, y: p.y,
          vx: Math.cos(angle) * 260, vy: Math.sin(angle) * 260,
          r: 5, damage: Math.floor(p.atk * 1.5),
          owner: 'player', color: '#88ddff', glowColor: '#ccffff',
          piercing: true, lifetime: 2000,
          onHitEffects: [{ type: 'slow', value: 0.5, remainingMs: 2000 }],
        });
      }
    },
    { name: 'Arcane Surge', mpCost: 25, cooldownMax: 12000, emoji: '✨',
      activate(G) {
        const p = G.player;
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          const d = dist(p.x, p.y, m.x, m.y);
          if (d < 150) {
            const dmg = Math.floor(p.atk * 3 * (1 - d / 200));
            monsterTakeDamage(G, m, dmg);
          }
        });
        G.world.shockwaves = G.world.shockwaves || [];
        G.world.shockwaves.push({ x: p.x, y: p.y, r: 10, maxR: 150, alpha: 1, color: '#cc88ff' });
        screenShake(G, 400, 5);
      }
    },
  ],
  rogue: [
    { name: 'Backstab', mpCost: 10, cooldownMax: 3000, emoji: '🗡',
      activate(G) {
        const p = G.player;
        const target = nearestMonster(G);
        if (!target) return;
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        p.x = target.x - Math.cos(angle) * (target.r + p.r + 2);
        p.y = target.y - Math.sin(angle) * (target.r + p.r + 2);
        const dmg = Math.floor(p.atk * 2);
        monsterTakeDamage(G, target, dmg, true);
        spawnHitParticles(G, target.x, target.y, '#40c060', 8);
      }
    },
    { name: 'Smoke Bomb', mpCost: 8, cooldownMax: 6000, emoji: '💨',
      activate(G) {
        const p = G.player;
        addEffect(p, { type: 'invincible', value: 0, remainingMs: 1500 });
        p.invincible = Math.max(p.invincible, 1500);
        G.world.particles.push(...Array.from({ length: 12 }, () => ({
          x: p.x + rng(-15, 15), y: p.y + rng(-15, 15),
          vx: rng(-20, 20), vy: rng(-20, 20),
          size: rng(4, 8), color: '#aaaaaa', alpha: 0.8, lifetime: 800,
        })));
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          if (dist(p.x, p.y, m.x, m.y) < 60) {
            addEffect(m, { type: 'slow', value: 0.5, remainingMs: 2000 });
          }
        });
      }
    },
    { name: 'Envenom', mpCost: 12, cooldownMax: 5000, emoji: '☠',
      activate(G) {
        G.player.envenomStacks = 5;
        spawnDamageNumber(G, G.player.x, G.player.y - 10, 'ENVENOM!', '#00ff44');
      }
    },
  ],
};

// ============================================================
// ITEMS
// ============================================================
const ITEMS = [
  { id:'iron_sword',    name:'Iron Sword',      emoji:'🗡️',  type:'weapon', rarity:'common',   effect:'+6 ATK',           atk:6 },
  { id:'steel_blade',   name:'Steel Blade',     emoji:'⚔️',  type:'weapon', rarity:'uncommon', effect:'+10 ATK',          atk:10 },
  { id:'flame_sword',   name:'Flame Sword',     emoji:'🔥',  type:'weapon', rarity:'rare',     effect:'+14 ATK +burn',    atk:14, onHit:[{type:'burn',value:3,remainingMs:2000}] },
  { id:'shadow_dagger', name:'Shadow Dagger',   emoji:'🌑',  type:'weapon', rarity:'epic',     effect:'+8 ATK +12% crit', atk:8, crit:0.12 },
  { id:'dragon_spear',  name:"Dragon's Spear",  emoji:'🐉',  type:'weapon', rarity:'legendary',effect:'+20 ATK +pierce',  atk:20, piercing:true },
  { id:'leather_armor', name:'Leather Armor',   emoji:'🧥',  type:'armor',  rarity:'common',   effect:'+5 DEF',           def:5 },
  { id:'chain_mail',    name:'Chain Mail',      emoji:'⛓️',  type:'armor',  rarity:'uncommon', effect:'+8 DEF',           def:8 },
  { id:'plate_armor',   name:'Plate Armor',     emoji:'🛡️',  type:'armor',  rarity:'rare',     effect:'+12 DEF',          def:12 },
  { id:'shadow_cloak',  name:'Shadow Cloak',    emoji:'🌘',  type:'armor',  rarity:'epic',     effect:'+7 DEF +10 SPD',   def:7, spd:10 },
  { id:'dragon_scale',  name:'Dragon Scale',    emoji:'🦎',  type:'armor',  rarity:'legendary',effect:'+18 DEF',          def:18 },
  { id:'hp_potion',     name:'HP Potion',       emoji:'🧪',  type:'consumable', rarity:'common',   effect:'Restore 40 HP',  heal:40 },
  { id:'mp_potion',     name:'MP Potion',       emoji:'💧',  type:'consumable', rarity:'common',   effect:'Restore 30 MP',  mpRestore:30 },
  { id:'elixir',        name:'Elixir',          emoji:'⚗️',  type:'consumable', rarity:'uncommon', effect:'Restore 70 HP+MP', heal:70, mpRestore:40 },
  { id:'speed_boots',   name:'Speed Boots',     emoji:'👟',  type:'relic',  rarity:'uncommon', effect:'+8 SPD',    spd:8 },
  { id:'berserker_ring',name:'Berserker Ring',  emoji:'💍',  type:'relic',  rarity:'rare',     effect:'+8 ATK +5% crit', atk:8, crit:0.05 },
  { id:'life_steal',    name:'Vampire Fang',    emoji:'🦷',  type:'relic',  rarity:'rare',     effect:'Life steal 15%',  lifeSteal:0.15 },
  { id:'thorns',        name:'Thorn Vest',      emoji:'🌵',  type:'relic',  rarity:'uncommon', effect:'Reflect 15% dmg', thorns:0.15 },
  { id:'crit_gem',      name:'Ruby Gem',        emoji:'💎',  type:'relic',  rarity:'uncommon', effect:'+15% crit',       crit:0.15 },
  { id:'hp_up',         name:'Heart Crystal',   emoji:'💗',  type:'relic',  rarity:'uncommon', effect:'+30 max HP',      maxHp:30 },
  { id:'mp_up',         name:'Mana Crystal',    emoji:'🔵',  type:'relic',  rarity:'uncommon', effect:'+30 max MP',      maxMp:30 },
  { id:'atk_up',        name:'Power Shard',     emoji:'🔺',  type:'relic',  rarity:'rare',     effect:'+12 ATK',         atk:12 },
  { id:'def_up',        name:'Iron Skin',       emoji:'🔒',  type:'relic',  rarity:'uncommon', effect:'+8 DEF',          def:8 },
  { id:'kill_stack',    name:"Killer's Mark",   emoji:'💀',  type:'relic',  rarity:'epic',     effect:'+1 ATK per kill', killStack:true },
  { id:'passive_regen', name:'Life Ring',       emoji:'💛',  type:'relic',  rarity:'rare',     effect:'Regen 2 HP/sec',  passiveRegen:2 },
  { id:'gold_magnet',   name:'Gold Magnet',     emoji:'🧲',  type:'relic',  rarity:'uncommon', effect:'+50% gold drops', goldBonus:0.5 },
  { id:'mega_hp',       name:'Giant Heart',     emoji:'❤️',  type:'relic',  rarity:'epic',     effect:'+60 max HP',      maxHp:60 },
  { id:'master_ring',   name:'Master Ring',     emoji:'🌟',  type:'relic',  rarity:'legendary',effect:'+10 all stats',   atk:10, def:10, spd:10, crit:0.10 },
  { id:'berserker_axe', name:'Berserker Axe',   emoji:'🪓',  type:'weapon', rarity:'uncommon', effect:'+8 ATK -2 DEF',   atk:8, def:-2 },
  { id:'quick_bow',     name:'Quick Bow',       emoji:'🏹',  type:'weapon', rarity:'uncommon', effect:'+5 ATK +6 SPD',   atk:5, spd:6 },
  { id:'mage_staff',    name:'Mage Staff',      emoji:'🪄',  type:'weapon', rarity:'rare',     effect:'+10 ATK +20 MP',  atk:10, maxMp:20 },
];

const SHOP_CATALOG = [
  { itemId:'hp_potion',  price:30 },
  { itemId:'mp_potion',  price:25 },
  { itemId:'elixir',     price:70 },
  { itemId:'iron_sword', price:60 },
  { itemId:'leather_armor', price:50 },
  { itemId:'speed_boots', price:80 },
  { itemId:'crit_gem',   price:90 },
  { itemId:'hp_up',      price:85 },
  { itemId:'life_steal', price:110 },
];

// ============================================================
// MONSTERS
// ============================================================
const MONSTERS_DEF = {
  slime:       { name:'Slime',       emoji:'🟢', color:'#44cc44', r:8,  hp:28,  atk:6,  def:0, spd:40,  xp:8,  gold:[3,8],   aiType:'chaser',    attackRate:1800, projectileType:null,    floorMin:1 },
  rat:         { name:'Rat',         emoji:'🐀', color:'#aa8844', r:6,  hp:18,  atk:5,  def:0, spd:70,  xp:6,  gold:[2,6],   aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:1 },
  goblin:      { name:'Goblin',      emoji:'👺', color:'#44aa44', r:7,  hp:35,  atk:9,  def:1, spd:55,  xp:12, gold:[5,12],  aiType:'rusher',    attackRate:0,    projectileType:null,    floorMin:1 },
  bat:         { name:'Bat',         emoji:'🦇', color:'#664488', r:6,  hp:22,  atk:7,  def:0, spd:65,  xp:9,  gold:[3,9],   aiType:'circler',   attackRate:2200, projectileType:'basic', floorMin:1 },
  mushroom:    { name:'Mushroom',    emoji:'🍄', color:'#cc4444', r:9,  hp:40,  atk:11, def:2, spd:0,   xp:14, gold:[6,14],  aiType:'stationary',attackRate:1500, projectileType:'spread',floorMin:2 },
  wolf:        { name:'Wolf',        emoji:'🐺', color:'#8899aa', r:8,  hp:45,  atk:12, def:1, spd:72,  xp:16, gold:[7,15],  aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:2 },
  skeleton:    { name:'Skeleton',    emoji:'💀', color:'#ddddbb', r:8,  hp:38,  atk:10, def:2, spd:38,  xp:15, gold:[8,16],  aiType:'shooter',   attackRate:1800, projectileType:'basic', floorMin:2 },
  orc:         { name:'Orc',         emoji:'👹', color:'#55aa55', r:12, hp:70,  atk:14, def:4, spd:32,  xp:22, gold:[10,20], aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:3 },
  spider:      { name:'Spider',      emoji:'🕷️', color:'#884422', r:7,  hp:35,  atk:9,  def:1, spd:52,  xp:14, gold:[6,14],  aiType:'shooter',   attackRate:2000, projectileType:'spread',floorMin:2 },
  lizardman:   { name:'Lizardman',   emoji:'🦎', color:'#44aa66', r:9,  hp:55,  atk:13, def:3, spd:46,  xp:18, gold:[9,18],  aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:3 },
  troll:       { name:'Troll',       emoji:'👾', color:'#448844', r:12, hp:90,  atk:16, def:6, spd:28,  xp:28, gold:[12,24], aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:3 },
  dark_mage:   { name:'Dark Mage',   emoji:'🧙', color:'#8822cc', r:8,  hp:50,  atk:18, def:2, spd:35,  xp:30, gold:[14,26], aiType:'shooter',   attackRate:1400, projectileType:'tracking',floorMin:4 },
  wraith:      { name:'Wraith',      emoji:'👻', color:'#aaaacc', r:7,  hp:44,  atk:14, def:1, spd:55,  xp:24, gold:[10,22], aiType:'circler',   attackRate:2000, projectileType:'basic', floorMin:4 },
  minotaur:    { name:'Minotaur',    emoji:'🐂', color:'#885522', r:12, hp:85,  atk:18, def:5, spd:60,  xp:35, gold:[16,30], aiType:'rusher',    attackRate:0,    projectileType:null,    floorMin:4 },
  dark_knight: { name:'Dark Knight', emoji:'🗡️', color:'#334455', r:10, hp:80,  atk:20, def:8, spd:42,  xp:38, gold:[18,34], aiType:'chaser',    attackRate:0,    projectileType:null,    floorMin:5 },
  boss_skeleton: { name:'BONE KING',   emoji:'💀', color:'#ffffff', r:14, hp:300, atk:16, def:4, spd:40,  xp:100, gold:[60,100], aiType:'boss_skeleton', attackRate:1200, projectileType:'spread', floorMin:1, isBoss:true },
  boss_mage:     { name:'DARK SORCERER',emoji:'🧙', color:'#cc44ff', r:14, hp:350, atk:22, def:3, spd:35,  xp:120, gold:[80,120], aiType:'boss_mage',     attackRate:1000, projectileType:'tracking',floorMin:1, isBoss:true },
  boss_warrior:  { name:'WARLORD',      emoji:'👹', color:'#ff4400', r:16, hp:400, atk:26, def:8, spd:50,  xp:140, gold:[100,150],aiType:'boss_warrior',  attackRate:1500, projectileType:'basic',   floorMin:1, isBoss:true },
  boss_dragon:   { name:'CHAOS DRAGON', emoji:'🐉', color:'#ff6600', r:18, hp:500, atk:30, def:10, spd:45, xp:200, gold:[150,200],aiType:'boss_dragon',   attackRate:900,  projectileType:'spread',  floorMin:1, isBoss:true },
  boss_lich:     { name:'LICH KING',    emoji:'💀', color:'#aaddff', r:16, hp:600, atk:28, def:6, spd:38,  xp:300, gold:[200,300],aiType:'boss_lich',     attackRate:800,  projectileType:'tracking',floorMin:1, isBoss:true },
};

const BOSSES_BY_FLOOR = ['boss_skeleton', 'boss_mage', 'boss_warrior', 'boss_dragon', 'boss_lich'];

function getFloorMonsters(floor) {
  return Object.keys(MONSTERS_DEF).filter(k => !MONSTERS_DEF[k].isBoss && MONSTERS_DEF[k].floorMin <= floor);
}

// ============================================================
// STATE
// ============================================================
let G = {};
let canvas, ctx;
let lastTs = 0;
let animFrame = null;
let keys = {};
let touch = { active: false, startX: 0, startY: 0, dx: 0, dy: 0, joystickId: null };
let isMobile = false;

// ============================================================
// ENTRY
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  initInput();
  showScreen('title-screen');
});

function resizeCanvas() {
  canvas.width  = LOGICAL_W;
  canvas.height = LOGICAL_H;
  const scale = Math.min(window.innerWidth / LOGICAL_W, window.innerHeight / LOGICAL_H);
  canvas.style.width  = LOGICAL_W * scale + 'px';
  canvas.style.height = LOGICAL_H * scale + 'px';
  canvas.style.position = 'absolute';
  canvas.style.left = ((window.innerWidth  - LOGICAL_W * scale) / 2) + 'px';
  canvas.style.top  = ((window.innerHeight - LOGICAL_H * scale) / 2) + 'px';
  ctx.imageSmoothingEnabled = false;
}

// ============================================================
// SCREEN / OVERLAY HELPERS
// ============================================================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function showOverlay(id) {
  document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

function hideOverlays() {
  document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
}

function toggleHighscores() {
  const el = document.getElementById('title-scores');
  if (el.classList.contains('hidden')) {
    el.classList.remove('hidden');
    el.innerHTML = renderHighscores();
  } else {
    el.classList.add('hidden');
  }
}

// ============================================================
// CLASS SELECTION + GAME START
// ============================================================
function selectClass(cls) {
  const def = CLASSES[cls];
  G = {
    phase: 'playing',
    autobattle: false,
    shake: { duration: 0, intensity: 0 },
    player: {
      class: cls,
      name: def.name,
      emoji: def.emoji,
      color: def.color,
      x: 0, y: 0,
      vx: 0, vy: 0,
      r: 7,
      hp: def.hp, maxHp: def.hp,
      mp: def.mp, maxMp: def.mp,
      atk: def.atk, def: def.def, spd: def.spd, crit: def.crit,
      baseAtk: def.atk, baseDef: def.def, baseSpd: def.spd,
      weapon: null, armor: null, relics: [], inventory: [],
      gold: 0, kills: 0, score: 0,
      stoppedTimer: 0, attackTimer: 0,
      hitFlash: 0, invincible: 0,
      facing: { x: 1, y: 0 },
      skills: SKILLS_DEF[cls].map(s => ({ ...s, cooldownCurrent: 0 })),
      effects: [],
      lifeSteal: 0, thorns: 0, passiveRegen: 0,
      killStack: false, killStackCount: 0,
      envenomStacks: 0,
      dashing: null,
      onHitEffects: [],  // from weapon
    },
    world: {
      floor: 1,
      dungeon: null,
      currentRoomIdx: 0,
      monsters: [],
      projectiles: [],
      particles: [],
      damageNumbers: [],
      shockwaves: [],
      camera: { x: 0, y: 0 },
      exitUnlocked: false,
      roomType: null,  // 'fight'|'shop'|'rest'|'boss'
    },
  };

  startFloor(1);
}

// ============================================================
// INPUT
// ============================================================
function initInput() {
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (G.phase === 'playing') {
      if (e.code === 'Digit1') activateSkill(0);
      if (e.code === 'Digit2') activateSkill(1);
      if (e.code === 'Digit3') activateSkill(2);
      if (e.code === 'KeyB') toggleAutobattle();
    }
    e.preventDefault && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code) && e.preventDefault();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  // Virtual joystick (touch)
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove',  onTouchMove,  { passive: false });
  canvas.addEventListener('touchend',   onTouchEnd,   { passive: false });
}

function onTouchStart(e) {
  e.preventDefault();
  if (G.phase !== 'playing') return;
  const t = e.changedTouches[0];
  touch.active = true;
  touch.startX = t.clientX;
  touch.startY = t.clientY;
  touch.dx = 0; touch.dy = 0;
  touch.joystickId = t.identifier;
}

function onTouchMove(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touch.joystickId) {
      touch.dx = t.clientX - touch.startX;
      touch.dy = t.clientY - touch.startY;
    }
  }
}

function onTouchEnd(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touch.joystickId) {
      touch.active = false;
      touch.dx = 0; touch.dy = 0;
    }
  }
}

function getInputDir() {
  let dx = 0, dy = 0;
  if (keys['ArrowLeft']  || keys['KeyA']) dx -= 1;
  if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
  if (keys['ArrowUp']    || keys['KeyW']) dy -= 1;
  if (keys['ArrowDown']  || keys['KeyS']) dy += 1;

  if (touch.active) {
    const mag = Math.sqrt(touch.dx * touch.dx + touch.dy * touch.dy);
    if (mag > 10) {
      dx = touch.dx / Math.max(mag, 40);
      dy = touch.dy / Math.max(mag, 40);
    }
  }
  return { dx, dy };
}

// ============================================================
// GAME LOOP
// ============================================================
function startGameLoop() {
  if (animFrame) cancelAnimationFrame(animFrame);
  lastTs = performance.now();
  animFrame = requestAnimationFrame(gameLoop);
}

function gameLoop(ts) {
  const dt = Math.min(ts - lastTs, 50);
  lastTs = ts;

  if (G.phase === 'playing') {
    update(dt);
    render();
  }

  animFrame = requestAnimationFrame(gameLoop);
}

function update(dt) {
  const p = G.player;

  // Screen shake decay
  if (G.shake.duration > 0) G.shake.duration -= dt;

  // Skill cooldowns
  p.skills.forEach(s => { if (s.cooldownCurrent > 0) s.cooldownCurrent -= dt; });

  // Timers
  if (p.hitFlash > 0)   p.hitFlash   -= dt;
  if (p.invincible > 0) p.invincible  -= dt;
  if (p.attackTimer > 0) p.attackTimer -= dt;

  // MP regen
  p.mp = Math.min(p.maxMp, p.mp + MP_REGEN_RATE * dt / 1000);

  // Passive HP regen
  if (p.passiveRegen > 0) p.hp = Math.min(p.maxHp, p.hp + p.passiveRegen * dt / 1000);

  // Update status effects on player
  updateEffects(p, dt);

  // Movement + auto-attack
  updatePlayer(dt);

  // Autobattle skill selection
  if (G.autobattle) autoPlayerAction();

  // Monsters
  updateMonsters(dt);

  // Projectiles
  updateProjectiles(dt);

  // Particles + damage numbers
  updateParticles(dt);
  updateDamageNumbers(dt);
  updateShockwaves(dt);

  // Check room clear
  checkRoomClear();

  // Check player dead
  if (p.hp <= 0) triggerGameOver();

  // Check room transitions (player walking between rooms)
  checkRoomTransition();

  // Update mobile skill buttons
  if (isMobile) updateSkillBtnLabels();
}

// ============================================================
// PLAYER UPDATE
// ============================================================
function updatePlayer(dt) {
  const p = G.player;
  const dtS = dt / 1000;

  // Dash ability
  if (p.dashing) {
    p.dashing.timer += dt;
    p.vx = p.dashing.vx;
    p.vy = p.dashing.vy;
    if (p.dashing.timer >= p.dashing.duration) p.dashing = null;
  } else {
    const { dx, dy } = getInputDir();
    const moving = dx !== 0 || dy !== 0;

    if (moving) {
      p.stoppedTimer = 0;
      let speedMult = 1;
      p.effects.forEach(e => { if (e.type === 'slow') speedMult *= (1 - e.value); });
      p.effects.forEach(e => { if (e.type === 'spdBuff') speedMult *= (1 + e.value); });

      const baseSpd = p.spd * 7 + 56;  // map spd stat to px/sec
      const mag = Math.sqrt(dx * dx + dy * dy) || 1;
      p.vx = (dx / mag) * baseSpd * speedMult;
      p.vy = (dy / mag) * baseSpd * speedMult;
      p.facing.x = dx / mag;
      p.facing.y = dy / mag;
    } else {
      p.vx *= 0.1;
      p.vy *= 0.1;
      p.stoppedTimer += dt;
    }
  }

  p.x += p.vx * dtS;
  p.y += p.vy * dtS;

  resolveWallCollision(p);
  clampToRoom(p);

  // Camera follows player
  const W = G.world;
  W.camera.x = clamp(p.x - LOGICAL_W / 2, 0, W.dungeon.w * TILE_SIZE - LOGICAL_W);
  W.camera.y = clamp(p.y - LOGICAL_H / 2, 0, W.dungeon.h * TILE_SIZE - LOGICAL_H);

  // Auto-attack
  tryAutoAttack();

  // Check exit
  checkExitEntry();
}

function tryAutoAttack() {
  const p = G.player;
  if (p.stoppedTimer < AUTO_ATTACK_DELAY) return;
  if (p.attackTimer > 0) return;

  const target = nearestMonster(G);
  if (!target) return;

  const angle = Math.atan2(target.y - p.y, target.x - p.x);
  const speed = 240;

  const onHit = [...(p.onHitEffects || [])];
  if (p.envenomStacks > 0) {
    onHit.push({ type: 'poison', value: 5, remainingMs: 4000 });
    p.envenomStacks--;
  }

  const piercing = p.weapon && p.weapon.piercing;

  fireProjectile(G, {
    x: p.x, y: p.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r: 4, damage: calcPlayerDmg(p),
    owner: 'player',
    color: '#f0c040', glowColor: '#ffe080',
    lifetime: 1800,
    onHitEffects: onHit,
    piercing: !!piercing,
  });

  const baseRate = 1000 - clamp(p.spd * 15, 0, 750);
  p.attackTimer = baseRate;
}

function calcPlayerDmg(p) {
  let atk = p.atk;
  p.effects.forEach(e => { if (e.type === 'atkBuff') atk *= (1 + e.value); });
  const isCrit = Math.random() < p.crit;
  const dmg = Math.floor(atk * (0.9 + Math.random() * 0.2) * (isCrit ? 2 : 1));
  return { value: dmg, isCrit };
}

function takeDamage(G, amount) {
  const p = G.player;
  if (p.invincible > 0) return;
  if (p.effects.some(e => e.type === 'invincible')) return;

  const reduced = Math.max(1, Math.floor(amount - p.def * 0.5));
  p.hp -= reduced;
  p.hitFlash = 80;
  p.invincible = INV_FRAMES;
  spawnDamageNumber(G, p.x, p.y - 10, reduced, '#ff4444');
  screenShake(G, 200, 3);

  // Thorns
  if (p.thorns > 0) {
    G.world.monsters.forEach(m => {
      if (!m.alive) return;
      if (dist(p.x, p.y, m.x, m.y) < 50) monsterTakeDamage(G, m, Math.floor(amount * p.thorns));
    });
  }
}

// ============================================================
// SKILLS
// ============================================================
function activateSkill(idx) {
  if (G.phase !== 'playing') return;
  const p = G.player;
  const sk = p.skills[idx];
  if (!sk) return;
  if (sk.cooldownCurrent > 0) return;
  if (p.mp < sk.mpCost) return;

  p.mp -= sk.mpCost;
  sk.cooldownCurrent = sk.cooldownMax;
  sk.activate(G);
}

function toggleAutobattle() {
  G.autobattle = !G.autobattle;
}

function autoPlayerAction() {
  const p = G.player;
  p.skills.forEach((sk, i) => {
    if (sk.cooldownCurrent <= 0 && p.mp >= sk.mpCost) activateSkill(i);
  });
}

// ============================================================
// MONSTERS
// ============================================================
function spawnMonster(G, type, x, y) {
  const def = MONSTERS_DEF[type];
  const scale = 1 + (G.world.floor - 1) * 0.18;
  const m = {
    id: Math.random(),
    type,
    x, y, vx: 0, vy: 0,
    r: def.r,
    hp: Math.floor(def.hp * scale),
    maxHp: Math.floor(def.hp * scale),
    atk: Math.floor(def.atk * scale),
    def: def.def,
    spd: def.spd,
    color: def.color,
    emoji: def.emoji,
    aiType: def.aiType,
    aiTimer: rng(0, 500),
    attackTimer: rng(0, def.attackRate),
    attackRate: def.attackRate,
    projectileType: def.projectileType,
    effects: [],
    hitFlash: 0,
    alive: true, dying: false, deathTimer: 0,
    gold: def.gold,
    xp: Math.floor(def.xp * scale),
    isBoss: def.isBoss || false,
    phase2: false,
  };
  G.world.monsters.push(m);
  return m;
}

function updateMonsters(dt) {
  G.world.monsters.forEach(m => {
    if (!m.alive) {
      if (m.dying) {
        m.deathTimer -= dt;
        if (m.deathTimer <= 0) m.alive = false;
      }
      return;
    }

    if (m.hitFlash > 0) m.hitFlash -= dt;
    updateEffects(m, dt);

    // Boss phase 2 at 50% HP
    if (m.isBoss && !m.phase2 && m.hp <= m.maxHp * 0.5) {
      m.phase2 = true;
      m.atk = Math.floor(m.atk * 1.4);
      m.spd = Math.floor(m.spd * 1.3);
      m.attackRate = Math.floor(m.attackRate * 0.65);
      spawnDamageNumber(G, m.x, m.y - 20, 'PHASE 2!', '#ff0000');
      screenShake(G, 500, 6);
    }

    const stunned = m.effects.some(e => e.type === 'stun');
    if (stunned) return;

    let speedMult = 1;
    m.effects.forEach(e => { if (e.type === 'slow') speedMult *= (1 - e.value); });

    updateMonsterAI(m, dt, speedMult);

    m.x += m.vx * dt / 1000;
    m.y += m.vy * dt / 1000;
    resolveWallCollision(m);
  });

  G.world.monsters = G.world.monsters.filter(m => m.alive);
}

function updateMonsterAI(m, dt, speedMult) {
  const p = G.player;
  const dx = p.x - m.x, dy = p.y - m.y;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = dx / d, ny = dy / d;

  m.aiTimer -= dt;
  if (m.attackTimer > 0) m.attackTimer -= dt;

  const spd = m.spd * speedMult;

  switch (m.aiType) {
    case 'chaser':
      m.vx = nx * spd; m.vy = ny * spd;
      if (m.attackTimer <= 0 && d < m.r + p.r + 4) {
        doMeleeAttack(m);
      }
      break;

    case 'rusher':
      if (m.aiTimer <= 0) {
        m.aiTimer = rng(800, 1600);
        if (d < 180) {
          m.vx = nx * spd * 2.2;
          m.vy = ny * spd * 2.2;
        } else {
          m.vx *= 0.3; m.vy *= 0.3;
        }
      }
      if (m.attackTimer <= 0 && d < m.r + p.r + 4) {
        doMeleeAttack(m);
      }
      break;

    case 'circler':
      const perp = { x: -ny, y: nx };
      m.vx = (nx * spd * 0.4 + perp.x * spd * 0.9);
      m.vy = (ny * spd * 0.4 + perp.y * spd * 0.9);
      if (m.attackTimer <= 0 && m.projectileType) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'shooter':
      // Keep distance, shoot
      if (d < 100) { m.vx = -nx * spd * 0.6; m.vy = -ny * spd * 0.6; }
      else if (d > 160) { m.vx = nx * spd * 0.5; m.vy = ny * spd * 0.5; }
      else { m.vx *= 0.8; m.vy *= 0.8; }
      if (m.attackTimer <= 0 && m.projectileType) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'stationary':
      m.vx = 0; m.vy = 0;
      if (m.attackTimer <= 0 && m.projectileType) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'boss_skeleton':
      m.vx = nx * spd; m.vy = ny * spd;
      if (m.attackTimer <= 0) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'boss_mage':
      if (d > 120) { m.vx = nx * spd * 0.5; m.vy = ny * spd * 0.5; }
      else { m.vx *= 0.7; m.vy *= 0.7; }
      if (m.attackTimer <= 0) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      // Teleport occasionally
      if (m.aiTimer <= 0 && m.phase2) {
        m.aiTimer = 4000;
        const room = currentRoom();
        if (room) {
          m.x = room.wx + rng(30, room.w * TILE_SIZE - 30);
          m.y = room.wy + rng(30, room.h * TILE_SIZE - 30);
        }
      }
      break;

    case 'boss_warrior':
      m.vx = nx * spd; m.vy = ny * spd;
      if (m.attackTimer <= 0 && d < m.r + p.r + 10) {
        doMeleeAttack(m);
      } else if (m.attackTimer <= 0 && m.phase2) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'boss_dragon':
      if (d > 80) { m.vx = nx * spd * 0.6; m.vy = ny * spd * 0.6; }
      if (m.attackTimer <= 0) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;

    case 'boss_lich':
      if (d > 140) { m.vx = nx * spd * 0.4; m.vy = ny * spd * 0.4; }
      else { m.vx *= 0.9; m.vy *= 0.9; }
      if (m.attackTimer <= 0) {
        doRangedAttack(m);
        m.attackTimer = m.attackRate;
      }
      break;
  }
}

function doMeleeAttack(m) {
  takeDamage(G, m.atk);
  m.attackTimer = m.attackRate || 1200;
}

function doRangedAttack(m) {
  const p = G.player;
  const dx = p.x - m.x, dy = p.y - m.y;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = dx / d, ny = dy / d;
  const speed = 130 + m.spd * 0.5;

  const baseDmg = Math.max(1, m.atk - Math.floor(G.player.def * 0.3));

  switch (m.projectileType) {
    case 'basic':
      fireProjectile(G, { x: m.x, y: m.y, vx: nx * speed, vy: ny * speed, r: 4, damage: baseDmg, owner: 'monster', color: '#ff4444', glowColor: '#ff8888', lifetime: 2000 });
      break;
    case 'spread':
      [-0.3, 0, 0.3].forEach(offset => {
        const angle = Math.atan2(ny, nx) + offset;
        fireProjectile(G, { x: m.x, y: m.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 4, damage: Math.floor(baseDmg * 0.7), owner: 'monster', color: '#ff6688', glowColor: '#ff99aa', lifetime: 1800 });
      });
      break;
    case 'tracking':
      fireProjectile(G, { x: m.x, y: m.y, vx: nx * (speed * 0.8), vy: ny * (speed * 0.8), r: 5, damage: baseDmg, owner: 'monster', color: '#cc44ff', glowColor: '#dd88ff', lifetime: 2500, tracking: true, trackTarget: 'player' });
      break;
  }
}

function monsterTakeDamage(G, m, dmgInput, isCritOverride) {
  const dmgObj = typeof dmgInput === 'object' ? dmgInput : { value: dmgInput, isCrit: isCritOverride || false };
  const reduced = Math.max(1, Math.floor(dmgObj.value - m.def * 0.3));
  m.hp -= reduced;
  m.hitFlash = 80;
  spawnDamageNumber(G, m.x, m.y - m.r - 4, reduced, dmgObj.isCrit ? '#ffffff' : '#ffdd44', dmgObj.isCrit);

  // Life steal
  if (G.player.lifeSteal > 0) {
    const heal = Math.floor(reduced * G.player.lifeSteal);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + heal);
    if (heal > 0) spawnDamageNumber(G, G.player.x, G.player.y - 10, '+' + heal, '#44ff88');
  }

  if (m.hp <= 0 && !m.dying) killMonster(G, m);
}

function killMonster(G, m) {
  m.dying = true;
  m.deathTimer = 300;
  const p = G.player;

  const goldAmt = Math.floor(rng(m.gold[0], m.gold[1]) * (1 + p.lifeSteal * 0));
  p.gold += goldAmt;
  p.kills++;
  p.score += m.xp;
  if (p.killStack) { p.killStackCount++; p.atk = p.baseAtk + p.killStackCount; }

  spawnDeathBurst(G, m);
  if (goldAmt > 0) spawnDamageNumber(G, m.x, m.y, '+' + goldAmt + '💰', '#f0c040');
}

// ============================================================
// PROJECTILES
// ============================================================
function fireProjectile(G, opts) {
  G.world.projectiles.push({
    id: Math.random(),
    x: opts.x, y: opts.y,
    vx: opts.vx, vy: opts.vy,
    r: opts.r || 4,
    damage: opts.damage,
    owner: opts.owner,
    color: opts.color || '#ffffff',
    glowColor: opts.glowColor || opts.color || '#ffffff',
    trail: [],
    lifetime: opts.lifetime || 2000,
    onHitEffects: opts.onHitEffects || [],
    alive: true,
    piercing: opts.piercing || false,
    tracking: opts.tracking || false,
    trackTarget: opts.trackTarget || null,
  });
}

function updateProjectiles(dt) {
  const W = G.world;
  const p = G.player;

  W.projectiles.forEach(proj => {
    if (!proj.alive) return;

    // Tracking projectiles steer toward player
    if (proj.tracking && proj.trackTarget === 'player') {
      const dx = p.x - proj.x, dy = p.y - proj.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const turnRate = 80 * dt / 1000;
      proj.vx += (dx / d) * turnRate * 60;
      proj.vy += (dy / d) * turnRate * 60;
      const spd = Math.sqrt(proj.vx * proj.vx + proj.vy * proj.vy);
      const maxSpd = 160;
      if (spd > maxSpd) { proj.vx = proj.vx / spd * maxSpd; proj.vy = proj.vy / spd * maxSpd; }
    }

    // Trail
    proj.trail.push({ x: proj.x, y: proj.y });
    if (proj.trail.length > 6) proj.trail.shift();

    proj.x += proj.vx * dt / 1000;
    proj.y += proj.vy * dt / 1000;
    proj.lifetime -= dt;

    if (proj.lifetime <= 0) { proj.alive = false; return; }

    // Wall collision
    const tx = Math.floor(proj.x / TILE_SIZE), ty = Math.floor(proj.y / TILE_SIZE);
    const tile = getTileAt(tx, ty);
    if (tile === TILE.WALL || tile === TILE.VOID) { proj.alive = false; return; }

    // Hit detection
    if (proj.owner === 'player') {
      W.monsters.forEach(m => {
        if (!m.alive || m.dying) return;
        if (circleCircle(proj, m)) {
          const dmgResult = typeof proj.damage === 'object' ? proj.damage : calcMonsterHit(proj.damage, p);
          monsterTakeDamage(G, m, dmgResult);
          proj.onHitEffects.forEach(eff => addEffect(m, { ...eff }));
          spawnHitParticles(G, proj.x, proj.y, proj.color, 4);
          if (!proj.piercing) proj.alive = false;
        }
      });
    } else {
      if (circleCircle(proj, p)) {
        takeDamage(G, typeof proj.damage === 'number' ? proj.damage : 5);
        spawnHitParticles(G, proj.x, proj.y, proj.color, 4);
        proj.alive = false;
      }
    }
  });

  W.projectiles = W.projectiles.filter(pr => pr.alive);
}

function calcMonsterHit(dmg, p) {
  const isCrit = Math.random() < p.crit;
  return { value: Math.floor(dmg * (isCrit ? 2 : 1)), isCrit };
}

// ============================================================
// EFFECTS
// ============================================================
function addEffect(entity, eff) {
  // Refresh or add
  const existing = entity.effects.find(e => e.type === eff.type);
  if (existing) { existing.remainingMs = Math.max(existing.remainingMs, eff.remainingMs); }
  else { entity.effects.push({ ...eff }); }
}

function updateEffects(entity, dt) {
  entity.effects.forEach(e => {
    e.remainingMs -= dt;
    // Burn/poison tick every 500ms
    if (e.type === 'burn' || e.type === 'poison') {
      e._tick = (e._tick || 0) + dt;
      if (e._tick >= 500) {
        e._tick -= 500;
        if (entity === G.player) {
          G.player.hp -= e.value;
          spawnDamageNumber(G, G.player.x, G.player.y - 10, e.value, e.type === 'burn' ? '#ff6600' : '#44ff00');
        } else {
          entity.hp -= e.value;
          if (entity.hp <= 0 && !entity.dying) killMonster(G, entity);
          spawnDamageNumber(G, entity.x, entity.y - entity.r, e.value, e.type === 'burn' ? '#ff6600' : '#44ff00');
        }
      }
    }
  });
  entity.effects = entity.effects.filter(e => e.remainingMs > 0);
}

// ============================================================
// PARTICLES + DAMAGE NUMBERS
// ============================================================
function spawnDeathBurst(G, entity) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    G.world.particles.push({
      x: entity.x, y: entity.y,
      vx: Math.cos(angle) * rng(30, 80),
      vy: Math.sin(angle) * rng(30, 80) - 20,
      size: rng(3, 7),
      color: entity.color,
      alpha: 1, lifetime: rng(300, 500),
    });
  }
}

function spawnHitParticles(G, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    G.world.particles.push({
      x, y,
      vx: rng(-60, 60), vy: rng(-60, 60),
      size: rng(2, 4), color,
      alpha: 1, lifetime: 250,
    });
  }
}

function spawnDamageNumber(G, x, y, value, color, isCrit) {
  G.world.damageNumbers.push({
    x, y, value: String(value),
    color: color || '#ffdd44',
    alpha: 1, lifetime: 900,
    vy: -35,
    isCrit: !!isCrit,
  });
}

function updateParticles(dt) {
  G.world.particles.forEach(p => {
    p.x += p.vx * dt / 1000;
    p.y += p.vy * dt / 1000;
    p.vy += 60 * dt / 1000; // gravity
    p.alpha -= dt / p.lifetime;
    p.lifetime -= dt;
  });
  G.world.particles = G.world.particles.filter(p => p.lifetime > 0);
}

function updateDamageNumbers(dt) {
  G.world.damageNumbers.forEach(n => {
    n.y += n.vy * dt / 1000;
    n.alpha -= dt / n.lifetime;
    n.lifetime -= dt;
  });
  G.world.damageNumbers = G.world.damageNumbers.filter(n => n.lifetime > 0);
}

function updateShockwaves(dt) {
  if (!G.world.shockwaves) return;
  G.world.shockwaves.forEach(s => {
    s.r += (s.maxR / 400) * dt;
    s.alpha -= dt / 400;
  });
  G.world.shockwaves = G.world.shockwaves.filter(s => s.alpha > 0);
}

function screenShake(G, duration, intensity) {
  G.shake.duration  = Math.max(G.shake.duration, duration);
  G.shake.intensity = Math.max(G.shake.intensity, intensity);
}

// ============================================================
// DUNGEON GENERATION
// ============================================================
function generateDungeon(floor) {
  const ROOM_COUNT = 5 + Math.min(floor, 3);
  const rooms = [];
  const mapW = 40, mapH = 26;
  const tiles = new Uint8Array(mapW * mapH);

  // Try to place rooms
  for (let attempt = 0; attempt < 200 && rooms.length < ROOM_COUNT; attempt++) {
    const rw = rngInt(11, 16), rh = rngInt(8, 12);
    const rx = rngInt(2, mapW - rw - 2), ry = rngInt(2, mapH - rh - 2);

    // Check overlap (with margin)
    let overlap = false;
    for (const r of rooms) {
      if (rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y) {
        overlap = true; break;
      }
    }
    if (!overlap) rooms.push({ x: rx, y: ry, w: rw, h: rh });
  }

  // Carve floors
  rooms.forEach(r => {
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++)
        tiles[y * mapW + x] = TILE.FLOOR;
  });

  // Connect rooms with corridors
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1], b = rooms[i];
    const ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2);
    const bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
    carveHCorridor(tiles, mapW, ax, bx, ay);
    carveVCorridor(tiles, mapW, ay, by, bx);
  }

  // Add walls around floors
  for (let y = 0; y < mapH; y++) {
    for (let x = 0; x < mapW; x++) {
      if (tiles[y * mapW + x] === TILE.FLOOR) continue;
      let adj = false;
      for (let dy = -1; dy <= 1 && !adj; dy++)
        for (let dx = -1; dx <= 1 && !adj; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < mapW && ny >= 0 && ny < mapH && tiles[ny * mapW + nx] === TILE.FLOOR)
            adj = true;
        }
      if (adj) tiles[y * mapW + x] = TILE.WALL;
    }
  }

  // Annotate rooms with world coords
  rooms.forEach(r => {
    r.wx = r.x * TILE_SIZE;
    r.wy = r.y * TILE_SIZE;
  });

  // Assign room types
  rooms.forEach((r, i) => {
    if (i === 0) r.type = 'spawn';
    else if (i === rooms.length - 1) r.type = 'boss';
    else {
      const roll = Math.random();
      if (roll < 0.1) r.type = 'shop';
      else if (roll < 0.2) r.type = 'rest';
      else r.type = 'fight';
    }
    r.cleared = i === 0;
    r.monsters = [];
  });

  return { tiles, w: mapW, h: mapH, rooms };
}

function carveHCorridor(tiles, mapW, x1, x2, y) {
  const minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
  for (let x = minX; x <= maxX; x++) {
    tiles[y * mapW + x] = TILE.FLOOR;
    if (y > 0) tiles[(y - 1) * mapW + x] = tiles[(y-1)*mapW+x] || TILE.FLOOR;
  }
}

function carveVCorridor(tiles, mapW, y1, y2, x) {
  const minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
  for (let y = minY; y <= maxY; y++) {
    tiles[y * mapW + x] = TILE.FLOOR;
    if (x > 0) tiles[y * mapW + (x - 1)] = tiles[y*mapW+(x-1)] || TILE.FLOOR;
  }
}

// ============================================================
// FLOOR START + ROOM ENTRY
// ============================================================
function startFloor(floor) {
  G.world.floor = floor;
  G.world.dungeon = generateDungeon(floor);
  G.world.monsters = [];
  G.world.projectiles = [];
  G.world.particles = [];
  G.world.damageNumbers = [];
  G.world.shockwaves = [];
  G.world.exitUnlocked = false;
  G.world.currentRoomIdx = 0;

  const spawnRoom = G.world.dungeon.rooms[0];
  G.player.x = spawnRoom.wx + spawnRoom.w * TILE_SIZE / 2;
  G.player.y = spawnRoom.wy + spawnRoom.h * TILE_SIZE / 2;

  // Hide all DOM screens/overlays and show canvas
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  hideOverlays();

  if (isMobile) {
    document.getElementById('skill-btn-container').classList.remove('hidden');
    updateSkillBtnLabels();
  }

  G.phase = 'playing';
  startGameLoop();
}

function enterRoom(roomIdx) {
  const W = G.world;
  W.currentRoomIdx = roomIdx;
  const room = W.dungeon.rooms[roomIdx];
  if (room.cleared) return;

  // Spawn monsters
  const pool = getFloorMonsters(W.floor);
  let count;
  if (room.type === 'boss') {
    const bossType = BOSSES_BY_FLOOR[Math.min(W.floor - 1, BOSSES_BY_FLOOR.length - 1)];
    const bx = room.wx + room.w * TILE_SIZE / 2;
    const by = room.wy + room.h * TILE_SIZE / 2;
    spawnMonster(G, bossType, bx, by);
    spawnDamageNumber(G, bx, by - 30, 'BOSS!', '#ff0000');
    screenShake(G, 600, 7);
  } else if (room.type === 'fight') {
    count = 2 + Math.min(W.floor, 4) + rngInt(0, 2);
    const positions = getRoomSpawnPositions(room, count);
    positions.forEach((pos, i) => {
      const type = pool[rngInt(0, pool.length - 1)];
      spawnMonster(G, type, pos.x, pos.y);
    });
  } else if (room.type === 'shop') {
    // Shop auto-opens when player enters
  } else if (room.type === 'rest') {
    // Rest auto-opens
  }
}

function getRoomSpawnPositions(room, count) {
  const positions = [];
  const p = G.player;
  const margin = 20;
  for (let attempt = 0; attempt < count * 20 && positions.length < count; attempt++) {
    const x = room.wx + margin + Math.random() * (room.w * TILE_SIZE - margin * 2);
    const y = room.wy + margin + Math.random() * (room.h * TILE_SIZE - margin * 2);
    if (dist(x, y, p.x, p.y) > 60 && getTileAt(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)) === TILE.FLOOR)
      positions.push({ x, y });
  }
  return positions;
}

function checkRoomClear() {
  const W = G.world;
  const room = W.dungeon.rooms[W.currentRoomIdx];
  if (room.cleared) return;
  if (room.type === 'spawn') { room.cleared = true; return; }

  if (W.monsters.filter(m => m.alive).length === 0) {
    room.cleared = true;

    if (room.type === 'shop') {
      G.phase = 'room_clear';
      showShop();
      return;
    }
    if (room.type === 'rest') {
      G.phase = 'room_clear';
      showRest();
      return;
    }
    if (room.type === 'boss') {
      // Last floor boss?
      if (W.floor >= FLOORS_TOTAL) {
        triggerVictory();
        return;
      }
      W.exitUnlocked = true;
      spawnDamageNumber(G, G.player.x, G.player.y - 20, 'FLOOR CLEARED!', '#f0c040');
      return;
    }

    // Regular fight: show loot
    G.phase = 'room_clear';
    showLootOverlay();
  }
}

function checkExitEntry() {
  if (!G.world.exitUnlocked) return;
  const W = G.world;
  const rooms = W.dungeon.rooms;
  const bossRoom = rooms[rooms.length - 1];
  // Exit: right edge of boss room
  const exitX = bossRoom.wx + bossRoom.w * TILE_SIZE - TILE_SIZE;
  const exitY = bossRoom.wy + bossRoom.h * TILE_SIZE / 2;
  if (dist(G.player.x, G.player.y, exitX, exitY) < 24) {
    enterNextFloor();
  }
}

function enterNextFloor() {
  const fade = document.getElementById('canvas-fade');
  fade.style.opacity = 1;
  setTimeout(() => {
    G.world.floor++;
    startFloor(G.world.floor);
    setTimeout(() => { fade.style.opacity = 0; }, 100);
  }, 500);
}

function currentRoom() {
  return G.world.dungeon ? G.world.dungeon.rooms[G.world.currentRoomIdx] : null;
}

// ============================================================
// COLLISION
// ============================================================
function circleCircle(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return dx * dx + dy * dy < (a.r + b.r) * (a.r + b.r);
}

function getTileAt(tx, ty) {
  const W = G.world;
  if (!W.dungeon) return TILE.VOID;
  if (tx < 0 || ty < 0 || tx >= W.dungeon.w || ty >= W.dungeon.h) return TILE.VOID;
  return W.dungeon.tiles[ty * W.dungeon.w + tx];
}

function resolveWallCollision(entity) {
  const r = entity.r;
  // Check 4 edges
  const checks = [
    { ox: -r, oy: 0 }, { ox: r,  oy: 0 },
    { ox: 0,  oy: -r }, { ox: 0,  oy: r },
  ];
  for (const c of checks) {
    const tx = Math.floor((entity.x + c.ox) / TILE_SIZE);
    const ty = Math.floor((entity.y + c.oy) / TILE_SIZE);
    const tile = getTileAt(tx, ty);
    if (tile === TILE.WALL || tile === TILE.VOID) {
      if (c.ox !== 0) entity.vx = 0;
      if (c.oy !== 0) entity.vy = 0;
      entity.x -= c.ox * 0.5;
      entity.y -= c.oy * 0.5;
    }
  }
}

function clampToRoom(entity) {
  const W = G.world;
  const r = entity.r;
  entity.x = clamp(entity.x, r, W.dungeon.w * TILE_SIZE - r);
  entity.y = clamp(entity.y, r, W.dungeon.h * TILE_SIZE - r);
}

// ============================================================
// ROOM TRANSITION DETECTION (player walks to next room)
// ============================================================
function checkRoomTransition() {
  const W = G.world;
  const p = G.player;
  W.dungeon.rooms.forEach((room, i) => {
    if (i === W.currentRoomIdx) return;
    if (p.x >= room.wx && p.x <= room.wx + room.w * TILE_SIZE &&
        p.y >= room.wy && p.y <= room.wy + room.h * TILE_SIZE) {
      W.currentRoomIdx = i;
      enterRoom(i);
    }
  });
}

// ============================================================
// RENDERING
// ============================================================
function render() {
  const W = G.world;
  const p = G.player;

  // Screen shake offset
  let shakeX = 0, shakeY = 0;
  if (G.shake.duration > 0) {
    shakeX = (Math.random() - 0.5) * G.shake.intensity * 2;
    shakeY = (Math.random() - 0.5) * G.shake.intensity * 2;
  }

  ctx.save();
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.translate(-W.camera.x + shakeX, -W.camera.y + shakeY);

  renderTilemap();
  renderShockwaves();
  renderProjectiles();
  renderMonsters();
  renderPlayer();
  renderParticles();
  renderDamageNumbers();
  renderExitMarker();

  ctx.restore();

  // HUD (screen space, no camera)
  renderHUD();
  if (isMobile) renderJoystick();
}

function renderTilemap() {
  const W = G.world;
  const d = W.dungeon;
  const cam = W.camera;

  const startX = Math.floor(cam.x / TILE_SIZE);
  const startY = Math.floor(cam.y / TILE_SIZE);
  const endX = Math.ceil((cam.x + LOGICAL_W) / TILE_SIZE);
  const endY = Math.ceil((cam.y + LOGICAL_H) / TILE_SIZE);

  for (let ty = startY; ty < endY; ty++) {
    for (let tx = startX; tx < endX; tx++) {
      if (tx < 0 || ty < 0 || tx >= d.w || ty >= d.h) continue;
      const tile = d.tiles[ty * d.w + tx];
      const px = tx * TILE_SIZE, py = ty * TILE_SIZE;

      switch (tile) {
        case TILE.FLOOR:
          ctx.fillStyle = '#1a1a2e';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Grid lines
          ctx.fillStyle = '#141424';
          ctx.fillRect(px, py, TILE_SIZE, 1);
          ctx.fillRect(px, py, 1, TILE_SIZE);
          break;
        case TILE.WALL:
          ctx.fillStyle = '#2a2a4a';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#3a3a6a';
          ctx.fillRect(px, py, TILE_SIZE, 2);
          ctx.fillRect(px, py, 2, TILE_SIZE);
          ctx.fillStyle = '#1a1a3a';
          ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
          ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
          break;
      }
    }
  }

  // Draw room type indicators (icons in center of non-spawn rooms)
  W.dungeon.rooms.forEach((room, i) => {
    if (i === 0 || room.cleared) return;
    const cx = room.wx + room.w * TILE_SIZE / 2;
    const cy = room.wy + room.h * TILE_SIZE / 2;
    // Only if in view
    if (cx < cam.x - 40 || cx > cam.x + LOGICAL_W + 40 || cy < cam.y - 40 || cy > cam.y + LOGICAL_H + 40) return;

    const icons = { fight:'⚔', boss:'👑', shop:'🏪', rest:'🔥' };
    const icon = icons[room.type] || '';
    ctx.font = '14px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.3;
    ctx.fillText(icon, cx, cy);
    ctx.globalAlpha = 1;
  });
}

function renderExitMarker() {
  if (!G.world.exitUnlocked) return;
  const rooms = G.world.dungeon.rooms;
  const bossRoom = rooms[rooms.length - 1];
  const ex = bossRoom.wx + bossRoom.w * TILE_SIZE - TILE_SIZE / 2;
  const ey = bossRoom.wy + bossRoom.h * TILE_SIZE / 2;

  ctx.fillStyle = '#f0c040';
  ctx.fillRect(ex - 8, ey - 8, 16, 16);
  ctx.fillStyle = '#000000';
  ctx.font = '10px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▼', ex, ey + 1);
}

function renderPlayer() {
  const p = G.player;
  const size = 14;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Invincibility flicker
  if (p.invincible > 0 && Math.floor(p.invincible / 100) % 2 === 0) {
    ctx.restore();
    return;
  }

  // Hit flash
  if (p.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
  } else {
    ctx.fillStyle = p.color;
  }

  ctx.fillRect(-size / 2, -size / 2, size, size);

  // Eye dot to show facing
  ctx.fillStyle = '#000000';
  ctx.fillRect(
    Math.round(p.facing.x * 3) - 1,
    Math.round(p.facing.y * 3) - 1,
    2, 2
  );

  ctx.restore();

  // Status effects indicator
  const hasPoison  = p.effects.some(e => e.type === 'poison');
  const hasBurn    = p.effects.some(e => e.type === 'burn');
  const hasBerserk = p.effects.some(e => e.type === 'atkBuff');
  if (hasPoison || hasBurn || hasBerserk) {
    ctx.font = '8px serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      (hasBurn ? '🔥' : '') + (hasPoison ? '☠' : '') + (hasBerserk ? '💢' : ''),
      p.x, p.y - 14
    );
  }
}

function renderMonsters() {
  G.world.monsters.forEach(m => {
    if (!m.alive && !m.dying) return;

    const alpha = m.dying ? (m.deathTimer / 300) : 1;
    ctx.globalAlpha = alpha;

    const size = m.r * 2;
    ctx.save();
    ctx.translate(m.x, m.y);

    if (m.hitFlash > 0) {
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = m.color;
    }
    ctx.fillRect(-m.r, -m.r, size, size);

    // Boss gets a darker square outline
    if (m.isBoss) {
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 2;
      ctx.strokeRect(-m.r, -m.r, size, size);
    }

    ctx.restore();
    ctx.globalAlpha = 1;

    // HP bar
    if (!m.dying) {
      const bw = size + 4, bh = 3;
      const bx = m.x - bw / 2, by = m.y - m.r - 7;
      ctx.fillStyle = '#440000';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = m.hp / m.maxHp > 0.5 ? '#44cc44' : m.hp / m.maxHp > 0.25 ? '#cccc44' : '#cc4444';
      ctx.fillRect(bx, by, bw * (m.hp / m.maxHp), bh);

      // Name for bosses
      if (m.isBoss) {
        ctx.fillStyle = '#ffdddd';
        ctx.font = 'bold 6px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(m.type.replace('boss_', '').toUpperCase(), m.x, m.y - m.r - 10);
      }
    }

    // Status effects icons
    const burns   = m.effects.some(e => e.type === 'burn');
    const poisons = m.effects.some(e => e.type === 'poison');
    const slowed  = m.effects.some(e => e.type === 'slow');
    const stunned = m.effects.some(e => e.type === 'stun');
    if (burns || poisons || slowed || stunned) {
      ctx.font = '7px serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        (burns ? '🔥' : '') + (poisons ? '☠' : '') + (slowed ? '❄' : '') + (stunned ? '⚡' : ''),
        m.x, m.y - m.r - (m.isBoss ? 16 : 9)
      );
    }
  });
}

function renderProjectiles() {
  G.world.projectiles.forEach(proj => {
    if (!proj.alive) return;

    // Trail
    proj.trail.forEach((pt, i) => {
      const alpha = (i / proj.trail.length) * 0.5;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = proj.color;
      const ts = proj.r * 0.6;
      ctx.fillRect(pt.x - ts / 2, pt.y - ts / 2, ts, ts);
    });

    ctx.globalAlpha = 1;
    ctx.fillStyle = proj.color;
    ctx.fillRect(proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2);

    // Glow center
    ctx.fillStyle = proj.glowColor || '#ffffff';
    ctx.fillRect(proj.x - 1, proj.y - 1, 2, 2);
  });
  ctx.globalAlpha = 1;
}

function renderParticles() {
  G.world.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

function renderDamageNumbers() {
  G.world.damageNumbers.forEach(n => {
    ctx.globalAlpha = Math.max(0, n.alpha);
    ctx.font = n.isCrit ? 'bold 9px "Press Start 2P", monospace' : '7px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color;
    ctx.fillText(n.value, n.x, n.y);
  });
  ctx.globalAlpha = 1;
}

function renderShockwaves() {
  if (!G.world.shockwaves) return;
  G.world.shockwaves.forEach(s => {
    ctx.globalAlpha = s.alpha * 0.6;
    ctx.strokeStyle = s.color || '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function renderHUD() {
  const p = G.player;
  const W = G.world;

  // Background strip
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, LOGICAL_W, 28);

  // HP bar
  const hpW = 90;
  ctx.fillStyle = '#440000';
  ctx.fillRect(6, 6, hpW, 7);
  ctx.fillStyle = '#cc2222';
  ctx.fillRect(6, 6, hpW * (p.hp / p.maxHp), 7);
  ctx.fillStyle = '#ff4444';
  ctx.fillRect(6, 6, Math.min(hpW * (p.hp / p.maxHp), hpW), 1);

  ctx.fillStyle = '#ffffff';
  ctx.font = '5px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HP ' + Math.ceil(p.hp) + '/' + p.maxHp, 7, 20);

  // MP bar
  const mpX = 102;
  ctx.fillStyle = '#001144';
  ctx.fillRect(mpX, 6, hpW, 7);
  ctx.fillStyle = '#2255cc';
  ctx.fillRect(mpX, 6, hpW * (p.mp / p.maxMp), 7);

  ctx.fillStyle = '#aaaaff';
  ctx.fillText('MP ' + Math.floor(p.mp) + '/' + p.maxMp, mpX + 1, 20);

  // Floor + score
  ctx.fillStyle = '#f0c040';
  ctx.textAlign = 'center';
  ctx.font = '5px "Press Start 2P", monospace';
  ctx.fillText('FL' + W.floor, LOGICAL_W / 2, 11);
  ctx.fillStyle = '#cccccc';
  ctx.fillText('💰' + p.gold, LOGICAL_W / 2, 22);

  // Skills
  renderSkillSlots();

  // Autobattle indicator
  if (G.autobattle) {
    ctx.fillStyle = '#44ff44';
    ctx.font = '5px "Press Start 2P", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('AUTO', LOGICAL_W - 4, 22);
  }
}

function renderSkillSlots() {
  const p = G.player;
  const slotW = 28, slotH = 18, startX = LOGICAL_W - 94, startY = 4;

  p.skills.forEach((sk, i) => {
    const x = startX + i * (slotW + 2);
    const isReady = sk.cooldownCurrent <= 0 && p.mp >= sk.mpCost;

    ctx.fillStyle = isReady ? '#1a2a1a' : '#1a1a1a';
    ctx.fillRect(x, startY, slotW, slotH);

    ctx.strokeStyle = isReady ? '#44cc44' : '#555555';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, startY, slotW, slotH);

    // Cooldown fill
    if (sk.cooldownCurrent > 0) {
      const pct = sk.cooldownCurrent / sk.cooldownMax;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, startY, slotW, Math.floor(slotH * pct));
    }

    // Label
    ctx.font = '5px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isReady ? '#aaffaa' : '#555555';
    ctx.fillText((i + 1) + ':' + sk.emoji, x + slotW / 2, startY + 11);
  });
}

function renderJoystick() {
  if (!touch.active) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = LOGICAL_W / rect.width;
  const scaleY = LOGICAL_H / rect.height;

  // Convert touch client coords to canvas logical coords
  const jx = (touch.startX - rect.left) * scaleX;
  const jy = (touch.startY - rect.top)  * scaleY;

  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(jx, jy, 30, 0, Math.PI * 2);
  ctx.stroke();

  const mag = Math.sqrt(touch.dx * touch.dx + touch.dy * touch.dy);
  const clampedMag = Math.min(mag, 40);
  const angle = Math.atan2(touch.dy, touch.dx);
  const knobX = jx + Math.cos(angle) * clampedMag * scaleX;
  const knobY = jy + Math.sin(angle) * clampedMag * scaleY;

  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(knobX, knobY, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ============================================================
// LOOT SYSTEM
// ============================================================
const ITEM_POOL = ITEMS;
const RARITY_WEIGHTS = { common: 50, uncommon: 30, rare: 15, epic: 4, legendary: 1 };

function pickLootItems(count) {
  const totalWeight = Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
  const result = [];
  const used = new Set();

  for (let i = 0; i < count * 10 && result.length < count; i++) {
    let roll = Math.random() * totalWeight;
    let rarity = 'common';
    for (const [r, w] of Object.entries(RARITY_WEIGHTS)) {
      roll -= w;
      if (roll <= 0) { rarity = r; break; }
    }
    const pool = ITEM_POOL.filter(it => it.rarity === rarity && !used.has(it.id));
    if (pool.length === 0) continue;
    const item = pool[rngInt(0, pool.length - 1)];
    used.add(item.id);
    result.push(item);
  }
  return result;
}

function showLootOverlay() {
  const items = pickLootItems(3);
  const container = document.getElementById('loot-cards');
  container.innerHTML = '';
  items.forEach(item => {
    const card = document.createElement('div');
    card.className = `loot-card rarity-${item.rarity}`;
    card.innerHTML = `
      <div class="loot-icon">${item.emoji}</div>
      <div class="loot-name">${item.name}</div>
      <div class="loot-type">${item.type.toUpperCase()} · ${item.rarity.toUpperCase()}</div>
      <div class="loot-effect">${item.effect}</div>
    `;
    card.onclick = () => {
      equipItem(G.player, item);
      resumeFromOverlay();
    };
    container.appendChild(card);
  });
  showOverlay('loot-overlay');
}

function skipLoot() {
  resumeFromOverlay();
}

function resumeFromOverlay() {
  hideOverlays();
  G.phase = 'playing';
}

// ============================================================
// SHOP
// ============================================================
function showShop() {
  const p = G.player;
  document.getElementById('shop-player-gold').textContent = p.gold;
  const container = document.getElementById('shop-items');
  container.innerHTML = '';

  const catalog = SHOP_CATALOG.slice(0, 6 + Math.min(G.world.floor, 3));
  catalog.forEach(entry => {
    const item = ITEMS.find(it => it.id === entry.itemId);
    if (!item) return;
    const div = document.createElement('div');
    div.className = 'shop-item';
    div.innerHTML = `
      <div class="shop-item-icon">${item.emoji}</div>
      <div class="shop-item-name">${item.name}</div>
      <div class="shop-item-effect">${item.effect}</div>
      <div class="shop-item-price">💰 ${entry.price}</div>
    `;
    div.onclick = () => {
      if (p.gold >= entry.price) {
        p.gold -= entry.price;
        equipItem(p, item);
        div.classList.add('sold-out');
        div.onclick = null;
        document.getElementById('shop-player-gold').textContent = p.gold;
      }
    };
    container.appendChild(div);
  });

  showOverlay('shop-overlay');
}

function leaveShop() {
  resumeFromOverlay();
}

// ============================================================
// REST
// ============================================================
function showRest() {
  document.getElementById('rest-message').textContent = '';
  showOverlay('rest-overlay');
}

function restAction(action) {
  const p = G.player;
  const msg = document.getElementById('rest-message');
  if (action === 'heal') {
    const healAmt = Math.floor(p.maxHp * 0.35);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    msg.textContent = `Healed ${healAmt} HP!`;
  } else if (action === 'upgrade') {
    if (p.weapon) { p.atk += 4; p.baseAtk += 4; p.weapon.atk = (p.weapon.atk || 0) + 4; }
    else if (p.armor) { p.def += 4; p.baseDef += 4; }
    msg.textContent = p.weapon ? '+4 ATK!' : '+4 DEF!';
  }
}

function leaveRest() {
  resumeFromOverlay();
}

// ============================================================
// ITEM EQUIPMENT
// ============================================================
function equipItem(p, item) {
  if (item.type === 'consumable') {
    if (item.heal)      p.hp = Math.min(p.maxHp, p.hp + item.heal);
    if (item.mpRestore) p.mp = Math.min(p.maxMp, p.mp + item.mpRestore);
    return;
  }

  if (item.type === 'weapon') {
    if (p.weapon) removeItemEffect(p, p.weapon);
    p.weapon = item;
    applyItemEffect(p, item);
  } else if (item.type === 'armor') {
    if (p.armor) removeItemEffect(p, p.armor);
    p.armor = item;
    applyItemEffect(p, item);
  } else if (item.type === 'relic') {
    p.relics.push(item);
    applyItemEffect(p, item);
  }
}

function applyItemEffect(p, item) {
  if (item.atk)    p.atk    += item.atk;
  if (item.def)    p.def    += item.def;
  if (item.spd)    p.spd    += item.spd;
  if (item.crit)   p.crit   += item.crit;
  if (item.maxHp)  { p.maxHp += item.maxHp; p.hp += item.maxHp; }
  if (item.maxMp)  { p.maxMp += item.maxMp; p.mp += item.maxMp; }
  if (item.lifeSteal)   p.lifeSteal  += item.lifeSteal;
  if (item.thorns)      p.thorns     += item.thorns;
  if (item.passiveRegen) p.passiveRegen += item.passiveRegen;
  if (item.killStack)   p.killStack   = true;
  if (item.onHit)  p.onHitEffects = [...(p.onHitEffects || []), ...item.onHit];
  if (item.piercing) p.weapon = { ...(p.weapon || {}), piercing: true };
}

function removeItemEffect(p, item) {
  if (item.atk)    p.atk    -= item.atk;
  if (item.def)    p.def    -= item.def;
  if (item.spd)    p.spd    -= item.spd;
  if (item.crit)   p.crit   -= item.crit;
  if (item.maxHp)  { p.maxHp -= item.maxHp; p.hp = Math.min(p.hp, p.maxHp); }
  if (item.maxMp)  { p.maxMp -= item.maxMp; p.mp = Math.min(p.mp, p.maxMp); }
  if (item.lifeSteal)   p.lifeSteal  -= item.lifeSteal;
  if (item.thorns)      p.thorns     -= item.thorns;
  if (item.passiveRegen) p.passiveRegen -= item.passiveRegen;
}

// ============================================================
// GAME OVER / VICTORY
// ============================================================
function triggerGameOver() {
  G.phase = 'gameover';
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
  saveHighscore(G.player.score, G.player.class, G.world.floor);
  document.getElementById('gameover-stats').innerHTML = buildEndStats();
  document.getElementById('skill-btn-container').classList.add('hidden');
  showScreen('gameover-screen');
}

function triggerVictory() {
  G.phase = 'victory';
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
  G.player.score += 5000;
  saveHighscore(G.player.score, G.player.class, G.world.floor);
  document.getElementById('victory-stats').innerHTML = buildEndStats();
  document.getElementById('skill-btn-container').classList.add('hidden');
  showScreen('victory-screen');
}

function buildEndStats() {
  const p = G.player;
  return `
    <div>CLASS: ${p.name}</div>
    <div>FLOOR: ${G.world.floor}</div>
    <div>KILLS: ${p.kills}</div>
    <div>GOLD: ${p.gold}</div>
    <div>SCORE: ${p.score}</div>
    <div>ATK: ${p.atk} DEF: ${p.def}</div>
  `;
}

// ============================================================
// HIGHSCORES
// ============================================================
function saveHighscore(score, cls, floor) {
  const scores = JSON.parse(localStorage.getItem('md_scores') || '[]');
  scores.push({ score, cls, floor, date: new Date().toLocaleDateString() });
  scores.sort((a, b) => b.score - a.score);
  scores.splice(10);
  localStorage.setItem('md_scores', JSON.stringify(scores));
}

function renderHighscores() {
  const scores = JSON.parse(localStorage.getItem('md_scores') || '[]');
  if (!scores.length) return '<p style="font-size:0.5rem;color:#888">No scores yet!</p>';
  return scores.map((s, i) =>
    `<div style="font-size:0.45rem;line-height:2">${i + 1}. ${s.cls?.toUpperCase()} · FL${s.floor} · ${s.score}pts · ${s.date}</div>`
  ).join('');
}

// ============================================================
// MOBILE SKILL BUTTON LABELS
// ============================================================
function updateSkillBtnLabels() {
  if (!G.player) return;
  G.player.skills.forEach((sk, i) => {
    const btn = document.getElementById('skill-btn-' + i);
    if (!btn) return;
    btn.innerHTML = `${sk.emoji}<br>${sk.name.split(' ')[0]}`;
    btn.classList.toggle('on-cooldown', sk.cooldownCurrent > 0);
  });
}

// ============================================================
// UTILS
// ============================================================
function nearestMonster(G) {
  const p = G.player;
  let nearest = null, nearestD = Infinity;
  G.world.monsters.forEach(m => {
    if (!m.alive || m.dying) return;
    const d = dist(p.x, p.y, m.x, m.y);
    if (d < nearestD) { nearestD = d; nearest = m; }
  });
  return nearest;
}

function dist(x1, y1, x2, y2) {
  const dx = x1 - x2, dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

function rng(min, max) {
  return min + Math.random() * (max - min);
}

function rngInt(min, max) {
  return Math.floor(rng(min, max + 1));
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

