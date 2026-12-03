'use strict';

// ============================================================
// CONSTANTS
// ============================================================
const LOGICAL_W = 480, LOGICAL_H = 320;
const OW_TILE  = 16;   // overworld tile size px
const AUTO_ATTACK_DELAY = 160;
const INV_FRAMES = 800;
const MP_REGEN_RATE = 5;

// ============================================================
// SPRITE PALETTE + PIXEL ART SPRITES
// ============================================================
const P = {
  _: null,
  k: '#111122', w: '#ffffff', W: '#ddddee',
  b: '#3366cc', B: '#1a3a8f', e: '#0a1a5f',
  y: '#f0c040', Y: '#c8900a', o: '#cc6622', O: '#8b4513',
  g: '#44cc44', G: '#1a8f1a', D: '#0d5c0d',
  p: '#aa44ff', P: '#6622cc', Q: '#3a1166',
  r: '#ee3333', R: '#aa1111',
  f: '#f4c08c', F: '#c87a3a',
  s: '#ccccee', S: '#888aaa',
  n: '#cccccc', N: '#999999',
  t: '#8b7355', T: '#5a4a30',
  c: '#44aacc', C: '#1a6688',
  q: '#ff6600', q2:'#ffaa00',
  v: '#553388', V: '#2a1a44',
};

// parseSpriteFrame: takes multi-line string, returns 2D color array
function parseSpriteFrame(str) {
  return str.trim().split('\n').map(row =>
    [...row.trim()].map(ch => P[ch] ?? null)
  );
}

const SPRITES = {};

// ─── WARRIOR (blue knight, gold chest, sword) ───────────────
SPRITES.warrior = [
  parseSpriteFrame(`
____kkkkkk______
___kBBBBBBk_____
___kBffffBk_____
___kBffffBk_____
___kkBkkBkk_____
__kyyyyyyyyk____
__kyyyyyyyyk____
__kyyyyyy_sk____
__kyyyyyy_sk____
__kBBk_BBk______
__kBBk_BBk______
__kBBk_BBk______
__kOOk_OOk______
__kTTk_TTk______
________________
________________`),
  parseSpriteFrame(`
____kkkkkk______
___kBBBBBBk_____
___kBffffBk_____
___kBffffBk_____
___kkBkkBkk_____
__kyyyyyyyyk____
__kyyyyyyyyk____
__kyyyyyy_sk____
__kyyyyyy_sk____
__kBBk_BBk______
__kBBkkBBk______
__kBBk_BBk______
__kOOkOOOk______
__kTTk_TTk______
________________
________________`),
];

// ─── MAGE (purple hat, robes, staff) ────────────────────────
SPRITES.mage = [
  parseSpriteFrame(`
____PPP_________
___PPPPPk_______
__kPPPPPPk______
__kQfffffk______
__kQfffffk______
___kPpppPk______
__kkppppppkk____
_ksPPPPPPPPk____
_ks_PPPpPP_k____
_ks__PP_PP__k___
_ks__PP_PP__k___
__s__PP_PP______
_____PP_PP______
_____PP_PP______
_____PP_PP______
________________`),
  parseSpriteFrame(`
____PPP_________
___PPPPPk_______
__kPPPPPPk______
__kQfffffk______
__kQfffffk______
___kPpppPk______
__kkppppppkk____
_ksPPPPPPPPk____
_ks_PPPpPP_k____
_ks__PP_PP__k___
__s__PPPP___k___
_____PPPP_______
_____PP_PP______
_____PP_PP______
_____PP_PP______
________________`),
];

// ─── ROGUE (dark hood, green cloak, daggers) ────────────────
SPRITES.rogue = [
  parseSpriteFrame(`
___kkkk_________
__kTTTTk________
__kTfTfk________
__kTfffk________
__kkTkTk________
__kGGGGGk_______
_kGGGGGGGk______
_kGGs_GGGk______
_kGGs_GGGk______
__kGk_kGk_______
__kGk_kGk_______
__kGk_kGk_______
__kOk_kOk_______
__kTk_kTk_______
________________
________________`),
  parseSpriteFrame(`
___kkkk_________
__kTTTTk________
__kTfTfk________
__kTfffk________
__kkTkTk________
__kGGGGGk_______
_kGGGGGGGk______
_kGGs_GGGk______
_kGGs_GGGk______
__kGkkGGk_______
__kGk_kGk_______
__kGkkkGk_______
__kOk_kOk_______
__kTkkTTk_______
________________
________________`),
];

// ─── SLIME (green blob) ─────────────────────────────────────
SPRITES.slime = [
  parseSpriteFrame(`
________________
________________
____kkkkkk______
___kggggggk_____
__kggggggggk____
__kgwkgwgggk____
__kggggggggk____
__kgggggggggk___
___kgggggggk____
___kggggggk_____
____kkgggk______
_____kkkk_______
________________
________________
________________
________________`),
  parseSpriteFrame(`
________________
________________
____kkkkkk______
___kggggggk_____
__kggggggggk____
__kgwkgwgggk____
__kggggggggk____
___kgggggggk____
___kggggggk_____
____kgggggk_____
_____kkkgk______
______kkk_______
________________
________________
________________
________________`),
];

// ─── GOBLIN (big head, small body, pointy ears) ─────────────
SPRITES.goblin = [
  parseSpriteFrame(`
________________
__k____k________
_kGGGGGGk_______
kGGGGGGGGk______
kGwkGGwkGk______
kGGGGGGGGk______
kGGGGGGGGk______
_kGGGGGGk_______
__kGGGGk________
__krrrrk________
___krrrk________
___kGkGk________
___kOkOk________
___kTkTk________
________________
________________`),
  parseSpriteFrame(`
________________
__k____k________
_kGGGGGGk_______
kGGGGGGGGk______
kGwkGGwkGk______
kGGGGGGGGk______
kGGGGGGGGk______
_kGGGGGGk_______
__kGGGGk________
__krrrrk________
___krrrk________
___kGkGk________
___kOkOk________
___kTkkTk_______
________________
________________`),
];

// ─── BAT (wings spread) ─────────────────────────────────────
SPRITES.bat = [
  parseSpriteFrame(`
________________
________________
_k____kk____k___
kVVk_kQQk_kVVk__
kVVVkQQQQkVVVk__
_kVVkQQQQkVVk___
__kkkQkkQkkk____
___kQQkkQQk_____
___kQfQQfQk_____
____kQQQQk______
_____kQQk_______
______kk________
________________
________________
________________
________________`),
  parseSpriteFrame(`
________________
k____kk____k____
kVVk_kQQk_kVVk__
kVVVkQQQQkVVVk__
_kVVQQkkQQVVk___
__kkQQkkQQkk____
___kQQkkQQk_____
___kQfQQfQk_____
____kQQQQk______
_____kQQk_______
______kk________
________________
________________
________________
________________
________________`),
];

// ─── MUSHROOM (red cap, white spots, pale body) ──────────────
SPRITES.mushroom = [
  parseSpriteFrame(`
________________
____kkkkkk______
___krrrrrrk_____
__krrwrwrrrk____
_krrrrwrrrrrk___
_krrrrrrrrrrk___
__krrrrrrrrk____
___kWWWWWWk_____
___kWfWWfWk_____
___kWWWWWWk_____
___kWWWWWWk_____
____kWWWWk______
____kkkkkk______
________________
________________
________________`),
  parseSpriteFrame(`
________________
____kkkkkk______
___krrrrrrk_____
__krrwrwrrrk____
_krrrrwrrrrrk___
_krrrrrrrrrrk___
__krrrrrrrrk____
___kWWWWWWk_____
___kWfWWfWk_____
___kWWWWWWk_____
___kkWWWWkk_____
____kWWWWk______
____kkkkkk______
________________
________________
________________`),
];

// ─── WOLF (grey quadruped) ───────────────────────────────────
SPRITES.wolf = [
  parseSpriteFrame(`
________________
________________
_____kkkk_______
____kNNNNk______
___kNNNwNNk_____
___kNNNNNNk_____
_kkkNNNNNNNkk___
kNNNNNNNNNNNNk__
kNNkNkkkNkNNNk__
_kNkk___kkNk____
_kNk_____kNk____
_kNk_____kNk____
_kSk_____kSk____
__k_______k_____
________________
________________`),
  parseSpriteFrame(`
________________
________________
_____kkkk_______
____kNNNNk______
___kNNNwNNk_____
___kNNNNNNk_____
_kkkNNNNNNNkk___
kNNNNNNNNNNNNk__
kNNkNkkkNkNNNk__
_kNkk___kkNk____
_kk______kNk____
__________kk____
__________kS____
________________
________________
________________`),
];

// ─── SKELETON (white bones, dark eyes) ──────────────────────
SPRITES.skeleton = [
  parseSpriteFrame(`
________________
____kkkkkk______
___knnnnnnk_____
___knwknwkk_____
___knnnnnnk_____
___kkknkkkk_____
____knnnnk______
___knnnnnnk_____
___knnnnnnk_____
___knkkknnk_____
___knnknnnk_____
___knnknnnk_____
___knkkknkk_____
___knnknnnk_____
________________
________________`),
  parseSpriteFrame(`
________________
____kkkkkk______
___knnnnnnk_____
___knwknwkk_____
___knnnnnnk_____
___kkknkkkk_____
____knnnnk______
___knnnnnnk_____
___knnnnnnk_____
___knkkknnk_____
___knnknnnk_____
____kknknnk_____
____kknkkkk_____
____knnknnnk____
________________
________________`),
];

// ─── BOSS SKELETON (crown, larger presence) ──────────────────
SPRITES.boss_skeleton = [
  parseSpriteFrame(`
___yyyyyyyyyy___
__ykykykykykyk__
___knnnnnnnnk___
___knWknWknnk___
___knnnnnnnnk___
___kknnnnnkkk___
____knnnnnnk____
__kknnnnnnnnnk__
__knnnnnnnnnnk__
__knnknnnknnkk__
__knnknnnknnkk__
___knnknnnknnk__
___knkkknkknnk__
___knnknnnknnk__
________________
________________`),
  parseSpriteFrame(`
___yyyyyyyyyy___
__ykykykykykyk__
___knnnnnnnnk___
___knWknWknnk___
___knnnnnnnnk___
___kknnnnnkkk___
____knnnnnnk____
__kknnnnnnnnnk__
__knnnnnnnnnnk__
__knnknnnknnkk__
__knnknnnknnkk__
___knnknnnknnk__
___knnknnnknnk__
___knkkkknkkkk__
________________
________________`),
];

// ─── DRAWSPRITE helper ───────────────────────────────────────
function drawSprite(name, x, y, frame = 0, alpha = 1, scale = 2) {
  const frames = SPRITES[name];
  if (!frames) {
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(x, y, 16 * scale, 16 * scale);
    return;
  }
  const grid = frames[frame % frames.length];
  ctx.globalAlpha = alpha;
  grid.forEach((row, ry) => {
    row.forEach((col, rx) => {
      if (!col) return;
      ctx.fillStyle = col;
      ctx.fillRect(x + rx * scale, y + ry * scale, scale, scale);
    });
  });
  ctx.globalAlpha = 1;
}

// ============================================================
// OVERWORLD MAP  (30 × 20 tiles = 480 × 320 px)
// ============================================================
const OW_TILE_W = 30, OW_TILE_H = 20;

// W=wall T=tree .=grass P=path ~=water S=shrine
const FLOOR_1_MAP = [
  'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  'W............................WWW',
  'W.TT...........T.............WW',
  'W..........PPP...............WW',
  'W..T.......P.P...T...........WW',
  'W..........PPP.......TT......WW',
  'W~~~.........................WW',
  'W~~~.........................WW',
  'W.....T...........S..........WW',
  'W........................T...WW',
  'W....PPP..............TT....WW',
  'W....P.P....................WW',
  'W....PPP.....T..............WW',
  'W...........................WW',
  'W..T........TT..............WW',
  'W.......................~~~..WW',
  'W.......................~~~..WW',
  'W...T.......S...............WW',
  'W...........................WW',
  'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
];

const PASSABLE = new Set(['.', 'P']);

function owTileAt(tx, ty) {
  if (ty < 0 || ty >= OW_TILE_H) return 'W';
  const row = FLOOR_1_MAP[ty] || '';
  return row[tx] || 'W';
}
function owPassable(tx, ty) { return PASSABLE.has(owTileAt(tx, ty)); }

// Floor 1 NPC list
const FLOOR_1_NPCS_DEF = [
  { id: 1, type: 'slime',    x: 80,  y: 60,  isBoss: false },
  { id: 2, type: 'goblin',   x: 220, y: 100, isBoss: false },
  { id: 3, type: 'bat',      x: 310, y: 55,  isBoss: false },
  { id: 4, type: 'mushroom', x: 160, y: 200, isBoss: false },
  { id: 5, type: 'wolf',     x: 380, y: 150, isBoss: false },
  { id: 6, type: 'skeleton', x: 90,  y: 260, isBoss: false },
  { id: 7, type: 'boss_skeleton', x: 420, y: 265, isBoss: true },
];

// ============================================================
// BATTLE ARENA
// ============================================================
const BATTLE_ARENA = {
  border: 32,
  floorColor: '#120d1e',
  borderColor: '#2a1a3a',
  accentColor: '#3a2a5a',
  playerSpawn: { x: 240, y: 240 },
  monsterSpawnArea: { x: 100, y: 60, w: 280, h: 100 },
  torches: [
    { x: 48, y: 48 }, { x: 432, y: 48 },
    { x: 48, y: 272 }, { x: 432, y: 272 },
  ],
};

// ============================================================
// CLASSES
// ============================================================
const CLASSES = {
  warrior: { name:'Warrior', emoji:'⚔️', sprite:'warrior', color:'#c0a060', hp:120, mp:40,  atk:15, def:10, spd:8,  crit:0.08 },
  mage:    { name:'Mage',    emoji:'🔮', sprite:'mage',    color:'#8060ff', hp:70,  mp:100, atk:22, def:4,  spd:10, crit:0.12 },
  rogue:   { name:'Rogue',   emoji:'🗡️', sprite:'rogue',   color:'#40c060', hp:90,  mp:60,  atk:18, def:6,  spd:16, crit:0.20 },
};

// ============================================================
// SKILLS
// ============================================================
const SKILLS_DEF = {
  warrior: [
    { name:'Shield Bash', mpCost:8,  cooldownMax:3000, emoji:'🛡',
      activate(G) {
        const p = G.player;
        const dx = p.facing.x, dy = p.facing.y;
        p.dashing = { vx:dx*200, vy:dy*200, duration:180, timer:0 };
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          if (dist(p.x,p.y,m.x,m.y) < 50) {
            monsterTakeDamage(G, m, Math.floor(p.atk*1.2));
            addEffect(m, {type:'stun', value:0, remainingMs:1500});
          }
        });
        screenShake(G, 200, 3);
      }},
    { name:'Berserker', mpCost:12, cooldownMax:8000, emoji:'💢',
      activate(G) {
        addEffect(G.player, {type:'atkBuff', value:0.5, remainingMs:4000});
        addEffect(G.player, {type:'spdBuff', value:0.5, remainingMs:4000});
        spawnDamageNumber(G, G.player.x, G.player.y-10, 'BERSERK!', '#ff4400');
      }},
    { name:'War Cry', mpCost:15, cooldownMax:10000, emoji:'📣',
      activate(G) {
        const p = G.player;
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          const d = dist(p.x,p.y,m.x,m.y);
          if (d < 120) {
            monsterTakeDamage(G, m, Math.floor(p.atk*0.8));
            const a = Math.atan2(m.y-p.y, m.x-p.x);
            m.vx += Math.cos(a)*120; m.vy += Math.sin(a)*120;
          }
        });
        G.world.shockwaves = G.world.shockwaves||[];
        G.world.shockwaves.push({x:p.x,y:p.y,r:10,maxR:120,alpha:1});
        screenShake(G, 300, 4);
      }},
  ],
  mage: [
    { name:'Fireball', mpCost:15, cooldownMax:4000, emoji:'🔥',
      activate(G) {
        const p = G.player, t = nearestMonster(G);
        if (!t) return;
        const a = Math.atan2(t.y-p.y, t.x-p.x);
        fireProjectile(G, {x:p.x,y:p.y, vx:Math.cos(a)*220,vy:Math.sin(a)*220,
          r:10, damage:Math.floor(p.atk*2), owner:'player', color:'#ff6600', glowColor:'#ff9900',
          piercing:true, lifetime:2000, onHitEffects:[{type:'burn',value:4,remainingMs:3000}]});
      }},
    { name:'Ice Lance', mpCost:12, cooldownMax:3000, emoji:'❄️',
      activate(G) {
        const p = G.player, t = nearestMonster(G);
        if (!t) return;
        const a = Math.atan2(t.y-p.y, t.x-p.x);
        fireProjectile(G, {x:p.x,y:p.y, vx:Math.cos(a)*260,vy:Math.sin(a)*260,
          r:5, damage:Math.floor(p.atk*1.5), owner:'player', color:'#88ddff', glowColor:'#ccffff',
          piercing:true, lifetime:2000, onHitEffects:[{type:'slow',value:0.5,remainingMs:2000}]});
      }},
    { name:'Arcane Surge', mpCost:25, cooldownMax:12000, emoji:'✨',
      activate(G) {
        const p = G.player;
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          const d = dist(p.x,p.y,m.x,m.y);
          if (d < 150) monsterTakeDamage(G, m, Math.floor(p.atk*3*(1-d/200)));
        });
        G.world.shockwaves = G.world.shockwaves||[];
        G.world.shockwaves.push({x:p.x,y:p.y,r:10,maxR:150,alpha:1,color:'#cc88ff'});
        screenShake(G, 400, 5);
      }},
  ],
  rogue: [
    { name:'Backstab', mpCost:10, cooldownMax:3000, emoji:'🗡',
      activate(G) {
        const p = G.player, t = nearestMonster(G);
        if (!t) return;
        const a = Math.atan2(t.y-p.y, t.x-p.x);
        p.x = t.x - Math.cos(a)*(t.r+p.r+2);
        p.y = t.y - Math.sin(a)*(t.r+p.r+2);
        monsterTakeDamage(G, t, Math.floor(p.atk*2), true);
        spawnHitParticles(G, t.x, t.y, '#40c060', 8);
      }},
    { name:'Smoke Bomb', mpCost:8, cooldownMax:6000, emoji:'💨',
      activate(G) {
        const p = G.player;
        addEffect(p, {type:'invincible', value:0, remainingMs:1500});
        p.invincible = Math.max(p.invincible, 1500);
        G.world.monsters.forEach(m => {
          if (!m.alive) return;
          if (dist(p.x,p.y,m.x,m.y) < 60) addEffect(m,{type:'slow',value:0.5,remainingMs:2000});
        });
      }},
    { name:'Envenom', mpCost:12, cooldownMax:5000, emoji:'☠',
      activate(G) {
        G.player.envenomStacks = 5;
        spawnDamageNumber(G, G.player.x, G.player.y-10, 'ENVENOM!', '#00ff44');
      }},
  ],
};

// ============================================================
// ITEMS + SHOP
// ============================================================
const ITEMS = [
  {id:'iron_sword',   name:'Iron Sword',    emoji:'🗡️', type:'weapon',    rarity:'common',    effect:'+6 ATK',           atk:6},
  {id:'steel_blade',  name:'Steel Blade',   emoji:'⚔️', type:'weapon',    rarity:'uncommon',  effect:'+10 ATK',          atk:10},
  {id:'flame_sword',  name:'Flame Sword',   emoji:'🔥', type:'weapon',    rarity:'rare',      effect:'+14 ATK +burn',    atk:14, onHit:[{type:'burn',value:3,remainingMs:2000}]},
  {id:'shadow_dagger',name:'Shadow Dagger', emoji:'🌑', type:'weapon',    rarity:'epic',      effect:'+8 ATK +12% crit', atk:8, crit:0.12},
  {id:'dragon_spear', name:"Dragon's Spear",emoji:'🐉', type:'weapon',    rarity:'legendary', effect:'+20 ATK +pierce',  atk:20, piercing:true},
  {id:'leather_armor',name:'Leather Armor', emoji:'🧥', type:'armor',     rarity:'common',    effect:'+5 DEF',           def:5},
  {id:'chain_mail',   name:'Chain Mail',    emoji:'⛓️', type:'armor',     rarity:'uncommon',  effect:'+8 DEF',           def:8},
  {id:'plate_armor',  name:'Plate Armor',   emoji:'🛡️', type:'armor',     rarity:'rare',      effect:'+12 DEF',          def:12},
  {id:'shadow_cloak', name:'Shadow Cloak',  emoji:'🌘', type:'armor',     rarity:'epic',      effect:'+7 DEF +10 SPD',   def:7, spd:10},
  {id:'dragon_scale', name:'Dragon Scale',  emoji:'🦎', type:'armor',     rarity:'legendary', effect:'+18 DEF',          def:18},
  {id:'hp_potion',    name:'HP Potion',     emoji:'🧪', type:'consumable',rarity:'common',    effect:'Restore 40 HP',    heal:40},
  {id:'mp_potion',    name:'MP Potion',     emoji:'💧', type:'consumable',rarity:'common',    effect:'Restore 30 MP',    mpRestore:30},
  {id:'elixir',       name:'Elixir',        emoji:'⚗️', type:'consumable',rarity:'uncommon',  effect:'Restore 70 HP+MP', heal:70, mpRestore:40},
  {id:'speed_boots',  name:'Speed Boots',   emoji:'👟', type:'relic',     rarity:'uncommon',  effect:'+8 SPD',           spd:8},
  {id:'berserker_ring',name:'Berserker Ring',emoji:'💍',type:'relic',     rarity:'rare',      effect:'+8 ATK +5% crit',  atk:8, crit:0.05},
  {id:'life_steal',   name:'Vampire Fang',  emoji:'🦷', type:'relic',     rarity:'rare',      effect:'Life steal 15%',   lifeSteal:0.15},
  {id:'thorns',       name:'Thorn Vest',    emoji:'🌵', type:'relic',     rarity:'uncommon',  effect:'Reflect 15% dmg',  thorns:0.15},
  {id:'crit_gem',     name:'Ruby Gem',      emoji:'💎', type:'relic',     rarity:'uncommon',  effect:'+15% crit',        crit:0.15},
  {id:'hp_up',        name:'Heart Crystal', emoji:'💗', type:'relic',     rarity:'uncommon',  effect:'+30 max HP',       maxHp:30},
  {id:'mp_up',        name:'Mana Crystal',  emoji:'🔵', type:'relic',     rarity:'uncommon',  effect:'+30 max MP',       maxMp:30},
  {id:'atk_up',       name:'Power Shard',   emoji:'🔺', type:'relic',     rarity:'rare',      effect:'+12 ATK',          atk:12},
  {id:'def_up',       name:'Iron Skin',     emoji:'🔒', type:'relic',     rarity:'uncommon',  effect:'+8 DEF',           def:8},
  {id:'kill_stack',   name:"Killer's Mark", emoji:'💀', type:'relic',     rarity:'epic',      effect:'+1 ATK per kill',  killStack:true},
  {id:'passive_regen',name:'Life Ring',     emoji:'💛', type:'relic',     rarity:'rare',      effect:'Regen 2 HP/sec',   passiveRegen:2},
  {id:'master_ring',  name:'Master Ring',   emoji:'🌟', type:'relic',     rarity:'legendary', effect:'+10 all stats',    atk:10, def:10, spd:10, crit:0.10},
  {id:'berserker_axe',name:'Berserker Axe', emoji:'🪓', type:'weapon',    rarity:'uncommon',  effect:'+8 ATK -2 DEF',    atk:8, def:-2},
  {id:'quick_bow',    name:'Quick Bow',     emoji:'🏹', type:'weapon',    rarity:'uncommon',  effect:'+5 ATK +6 SPD',    atk:5, spd:6},
  {id:'mage_staff',   name:'Mage Staff',    emoji:'🪄', type:'weapon',    rarity:'rare',      effect:'+10 ATK +20 MP',   atk:10, maxMp:20},
];

const SHOP_CATALOG = [
  {itemId:'hp_potion',  price:30}, {itemId:'mp_potion',   price:25},
  {itemId:'elixir',     price:70}, {itemId:'iron_sword',  price:60},
  {itemId:'leather_armor',price:50},{itemId:'speed_boots', price:80},
  {itemId:'crit_gem',   price:90}, {itemId:'hp_up',       price:85},
  {itemId:'life_steal', price:110},
];

// ============================================================
// MONSTERS
// ============================================================
const MONSTERS_DEF = {
  slime:       {name:'Slime',      sprite:'slime',       color:'#44cc44',r:8, hp:28, atk:6, def:0,spd:40, xp:8,  gold:[3,8],  aiType:'chaser',  attackRate:1800,projectileType:null,     floorMin:1},
  rat:         {name:'Rat',        sprite:'slime',       color:'#aa8844',r:6, hp:18, atk:5, def:0,spd:70, xp:6,  gold:[2,6],  aiType:'chaser',  attackRate:0,   projectileType:null,     floorMin:1},
  goblin:      {name:'Goblin',     sprite:'goblin',      color:'#44aa44',r:7, hp:35, atk:9, def:1,spd:55, xp:12, gold:[5,12], aiType:'rusher',  attackRate:0,   projectileType:null,     floorMin:1},
  bat:         {name:'Bat',        sprite:'bat',         color:'#664488',r:6, hp:22, atk:7, def:0,spd:65, xp:9,  gold:[3,9],  aiType:'circler', attackRate:2200,projectileType:'basic',  floorMin:1},
  mushroom:    {name:'Mushroom',   sprite:'mushroom',    color:'#cc4444',r:9, hp:40, atk:11,def:2,spd:0,  xp:14, gold:[6,14], aiType:'stationary',attackRate:1500,projectileType:'spread',floorMin:1},
  wolf:        {name:'Wolf',       sprite:'wolf',        color:'#8899aa',r:8, hp:45, atk:12,def:1,spd:72, xp:16, gold:[7,15], aiType:'chaser',  attackRate:0,   projectileType:null,     floorMin:1},
  skeleton:    {name:'Skeleton',   sprite:'skeleton',    color:'#ddddbb',r:8, hp:38, atk:10,def:2,spd:38, xp:15, gold:[8,16], aiType:'shooter', attackRate:1800,projectileType:'basic',  floorMin:1},
  orc:         {name:'Orc',        sprite:'goblin',      color:'#55aa55',r:12,hp:70, atk:14,def:4,spd:32, xp:22, gold:[10,20],aiType:'chaser',  attackRate:0,   projectileType:null,     floorMin:2},
  spider:      {name:'Spider',     sprite:'bat',         color:'#884422',r:7, hp:35, atk:9, def:1,spd:52, xp:14, gold:[6,14], aiType:'shooter', attackRate:2000,projectileType:'spread', floorMin:2},
  troll:       {name:'Troll',      sprite:'goblin',      color:'#448844',r:12,hp:90, atk:16,def:6,spd:28, xp:28, gold:[12,24],aiType:'chaser',  attackRate:0,   projectileType:null,     floorMin:2},
  dark_mage:   {name:'Dark Mage',  sprite:'mage',        color:'#8822cc',r:8, hp:50, atk:18,def:2,spd:35, xp:30, gold:[14,26],aiType:'shooter', attackRate:1400,projectileType:'tracking',floorMin:3},
  boss_skeleton:{name:'BONE KING', sprite:'boss_skeleton',color:'#ffffff',r:16,hp:350,atk:18,def:5,spd:40,xp:200,gold:[80,120],aiType:'boss_skeleton',attackRate:1200,projectileType:'spread',floorMin:1,isBoss:true},
};

function getWeakMonsterType() {
  const weak = ['slime','rat','goblin','bat'];
  return weak[rngInt(0, weak.length-1)];
}

function getBattleEncounter(npcType) {
  if (npcType === 'boss_skeleton') return ['boss_skeleton'];
  const count = rngInt(1, 3);
  const types = Array.from({length: count}, () => npcType);
  const fillerCount = rngInt(0, 2);
  for (let i = 0; i < fillerCount; i++) types.push(getWeakMonsterType());
  return types;
}

// ============================================================
// GLOBAL STATE
// ============================================================
let G = {};
let canvas, ctx;
let lastTs = 0;
let animFrame = null;
let keys = {};
let touch = { active:false, startX:0, startY:0, dx:0, dy:0, joystickId:null };
let isMobile = false;
let overworldTime = 0; // ms, for water shimmer / NPC bob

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
  document.getElementById(id)?.classList.remove('hidden');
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
// CLASS SELECTION
// ============================================================
function selectClass(cls) {
  const def = CLASSES[cls];
  G = {
    phase: 'overworld',
    autobattle: false,
    shake: {duration:0, intensity:0},
    player: {
      class: cls, name: def.name, emoji: def.emoji,
      sprite: def.sprite, color: def.color,
      x: 48, y: 160,   // overworld start (tile 3,10)
      vx: 0, vy: 0, r: 7,
      hp: def.hp, maxHp: def.hp,
      mp: def.mp, maxMp: def.mp,
      atk: def.atk, def: def.def, spd: def.spd, crit: def.crit,
      baseAtk: def.atk, baseDef: def.def, baseSpd: def.spd,
      weapon: null, armor: null, relics: [], inventory: [],
      gold: 0, kills: 0, score: 0,
      stoppedTimer: 0, attackTimer: 0,
      hitFlash: 0, invincible: 0,
      facing: {x:1, y:0},
      walkFrame: 0, walkTimer: 0,
      skills: SKILLS_DEF[cls].map(s => ({...s, cooldownCurrent:0})),
      effects: [],
      lifeSteal:0, thorns:0, passiveRegen:0,
      killStack:false, killStackCount:0, envenomStacks:0,
      dashing: null, onHitEffects: [],
    },
    overworld: {
      npcs: FLOOR_1_NPCS_DEF.map(n => ({
        ...n, vx:0, vy:0,
        wanderTimer: rng(0, 2000),
        defeated: false,
        bobPhase: rng(0, Math.PI*2),
      })),
      floor: 1,
    },
    world: {
      monsters: [], projectiles: [], particles: [],
      damageNumbers: [], shockwaves: [],
      camera: {x:0, y:0},
    },
    battle: {
      sourceNpcId: null,
      returnX: 48, returnY: 160,
      active: false,
    },
  };

  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  hideOverlays();
  if (isMobile) {
    document.getElementById('skill-btn-container').classList.add('hidden');
  }
  startGameLoop();
}

// ============================================================
// INPUT
// ============================================================
function initInput() {
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (G.phase === 'battle') {
      if (e.code === 'Digit1') activateSkill(0);
      if (e.code === 'Digit2') activateSkill(1);
      if (e.code === 'Digit3') activateSkill(2);
      if (e.code === 'KeyB') toggleAutobattle();
    }
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  canvas.addEventListener('touchstart', onTouchStart, {passive:false});
  canvas.addEventListener('touchmove',  onTouchMove,  {passive:false});
  canvas.addEventListener('touchend',   onTouchEnd,   {passive:false});
}

function onTouchStart(e) {
  e.preventDefault();
  const t = e.changedTouches[0];
  touch.active = true;
  touch.startX = t.clientX; touch.startY = t.clientY;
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
      touch.active = false; touch.dx = 0; touch.dy = 0;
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
    const mag = Math.sqrt(touch.dx*touch.dx + touch.dy*touch.dy);
    if (mag > 10) { dx = touch.dx/Math.max(mag,40); dy = touch.dy/Math.max(mag,40); }
  }
  return {dx, dy};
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
  overworldTime += dt;

  if (G.phase === 'overworld') {
    updateOverworld(dt);
    renderOverworld();
  } else if (G.phase === 'battle') {
    updateBattle(dt);
    renderBattle();
  }

  animFrame = requestAnimationFrame(gameLoop);
}

// ============================================================
// OVERWORLD UPDATE
// ============================================================
function updateOverworld(dt) {
  const p = G.player;
  const dtS = dt / 1000;

  // Player movement
  const {dx, dy} = getInputDir();
  const moving = dx !== 0 || dy !== 0;
  const owSpd = 80 + p.spd * 3;

  if (moving) {
    const mag = Math.sqrt(dx*dx + dy*dy) || 1;
    const nx = dx/mag, ny = dy/mag;
    const newX = p.x + nx * owSpd * dtS;
    const newY = p.y + ny * owSpd * dtS;

    // Tile collision (check center + edges)
    const r = 6;
    const canMoveX = owPassable(Math.floor((newX+r)/OW_TILE), Math.floor(p.y/OW_TILE)) &&
                     owPassable(Math.floor((newX-r)/OW_TILE), Math.floor(p.y/OW_TILE));
    const canMoveY = owPassable(Math.floor(p.x/OW_TILE), Math.floor((newY+r)/OW_TILE)) &&
                     owPassable(Math.floor(p.x/OW_TILE), Math.floor((newY-r)/OW_TILE));

    if (canMoveX) p.x = newX;
    if (canMoveY) p.y = newY;

    // Clamp to map
    p.x = clamp(p.x, r, OW_TILE_W * OW_TILE - r);
    p.y = clamp(p.y, r, OW_TILE_H * OW_TILE - r);

    if (dx !== 0) p.facing.x = Math.sign(dx);
    p.facing.y = dy !== 0 ? Math.sign(dy) : 0;

    // Walk animation
    p.walkTimer += dt;
    if (p.walkTimer > 200) { p.walkTimer = 0; p.walkFrame = 1 - p.walkFrame; }
  } else {
    p.walkFrame = 0;
    p.walkTimer = 0;
  }

  // NPC wandering AI
  updateNPCs(dt);

  // Battle trigger: player touches NPC
  checkBattleTrigger();
}

function updateNPCs(dt) {
  const dtS = dt / 1000;
  G.overworld.npcs.forEach(npc => {
    if (npc.defeated) return;
    npc.wanderTimer -= dt;
    if (npc.wanderTimer <= 0) {
      npc.wanderTimer = rng(1000, 3000);
      const angle = rng(0, Math.PI * 2);
      const spd = rng(15, 35);
      npc.vx = Math.cos(angle) * spd;
      npc.vy = Math.sin(angle) * spd;
    }
    const newX = npc.x + npc.vx * dtS;
    const newY = npc.y + npc.vy * dtS;
    const r = 6;
    if (owPassable(Math.floor(newX/OW_TILE), Math.floor(npc.y/OW_TILE))) npc.x = newX;
    else { npc.vx = 0; npc.wanderTimer = 0; }
    if (owPassable(Math.floor(npc.x/OW_TILE), Math.floor(newY/OW_TILE))) npc.y = newY;
    else { npc.vy = 0; npc.wanderTimer = 0; }
    npc.x = clamp(npc.x, r, OW_TILE_W * OW_TILE - r);
    npc.y = clamp(npc.y, r, OW_TILE_H * OW_TILE - r);
  });
}

function checkBattleTrigger() {
  if (G.battle.active) return;
  const p = G.player;
  for (const npc of G.overworld.npcs) {
    if (npc.defeated) continue;
    if (dist(p.x, p.y, npc.x, npc.y) < 14) {
      startBattle(npc);
      return;
    }
  }
}

// ============================================================
// OVERWORLD RENDERING
// ============================================================
function renderOverworld() {
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  renderOverworldMap();
  renderOverworldNPCs();
  renderOverworldPlayer();
  renderOverworldHUD();
}

function renderOverworldMap() {
  for (let ty = 0; ty < OW_TILE_H; ty++) {
    for (let tx = 0; tx < OW_TILE_W; tx++) {
      const tile = owTileAt(tx, ty);
      const px = tx * OW_TILE, py = ty * OW_TILE;
      drawOwTile(tile, px, py, tx, ty);
    }
  }
}

function drawOwTile(tile, px, py, tx, ty) {
  switch (tile) {
    case '.': {
      ctx.fillStyle = '#2d6a2d';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      ctx.fillStyle = '#1e5c1e';
      ctx.fillRect(px, py, OW_TILE, 1);
      ctx.fillRect(px, py, 1, OW_TILE);
      // Occasional grass highlight dot
      if ((tx*7+ty*13)%17 === 0) {
        ctx.fillStyle = '#3a8a3a';
        ctx.fillRect(px+5, py+5, 2, 2);
      }
      break;
    }
    case 'P': {
      ctx.fillStyle = '#8b7355';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      ctx.fillStyle = '#7a6245';
      ctx.fillRect(px, py, OW_TILE, 1);
      ctx.fillRect(px, py, 1, OW_TILE);
      break;
    }
    case 'W': {
      ctx.fillStyle = '#3a3028';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      ctx.fillStyle = '#4a4038';
      ctx.fillRect(px, py, OW_TILE, 2);
      ctx.fillRect(px, py, 2, OW_TILE);
      ctx.fillStyle = '#2a2018';
      ctx.fillRect(px+OW_TILE-2, py, 2, OW_TILE);
      ctx.fillRect(px, py+OW_TILE-2, OW_TILE, 2);
      break;
    }
    case 'T': {
      // Grass base
      ctx.fillStyle = '#2d6a2d';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      // Tree trunk
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(px+6, py+10, 4, 6);
      // Tree canopy (layered circles via rects)
      ctx.fillStyle = '#1a5a1a';
      ctx.fillRect(px+2, py+2, 12, 10);
      ctx.fillStyle = '#2a7a2a';
      ctx.fillRect(px+3, py+1, 10, 9);
      ctx.fillStyle = '#1a4a1a';
      ctx.fillRect(px+1, py+4, 14, 7);
      break;
    }
    case '~': {
      const shimmer = Math.sin(overworldTime/400 + tx*0.8 + ty*1.2) * 0.5 + 0.5;
      ctx.fillStyle = '#1a3a6a';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      ctx.fillStyle = `rgba(42,90,170,${shimmer * 0.6})`;
      ctx.fillRect(px+1, py+4, OW_TILE-2, 3);
      ctx.fillRect(px+2, py+10, OW_TILE-4, 3);
      break;
    }
    case 'S': {
      ctx.fillStyle = '#2d6a2d';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
      // Stone pillar
      ctx.fillStyle = '#666688';
      ctx.fillRect(px+5, py+2, 6, 14);
      ctx.fillStyle = '#8888aa';
      ctx.fillRect(px+5, py+2, 6, 2);
      ctx.fillRect(px+4, py+12, 8, 4);
      ctx.fillStyle = '#444466';
      ctx.fillRect(px+9, py+2, 2, 14);
      break;
    }
    default:
      ctx.fillStyle = '#1a1a2a';
      ctx.fillRect(px, py, OW_TILE, OW_TILE);
  }
}

function renderOverworldNPCs() {
  G.overworld.npcs.forEach(npc => {
    if (npc.defeated) return;
    const bob = Math.sin(overworldTime / 400 + npc.bobPhase) * 2;
    const sx = npc.x - 16;
    const sy = npc.y - 24 + bob;

    // Ghostly shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 4, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw sprite at 60% opacity (ghostly)
    const spriteName = MONSTERS_DEF[npc.type]?.sprite || 'slime';
    drawSprite(spriteName, Math.round(sx), Math.round(sy), 0, npc.isBoss ? 0.9 : 0.65);

    // Boss indicator crown glow
    if (npc.isBoss) {
      ctx.fillStyle = 'rgba(240,192,64,0.5)';
      ctx.fillRect(npc.x-10, sy-4, 20, 2);
    }
  });
}

function renderOverworldPlayer() {
  const p = G.player;
  const sx = Math.round(p.x - 16);
  const sy = Math.round(p.y - 24);
  const flipX = p.facing.x < 0;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSprite(p.sprite, sx, sy, p.walkFrame, 1, 2);

  // Name tag
  ctx.font = '5px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p.name, p.x, sy - 2);
}

function renderOverworldHUD() {
  const p = G.player;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, LOGICAL_W, 24);

  const hpW = 80;
  ctx.fillStyle = '#440000'; ctx.fillRect(6, 5, hpW, 6);
  ctx.fillStyle = '#cc2222'; ctx.fillRect(6, 5, hpW*(p.hp/p.maxHp), 6);
  ctx.fillStyle = '#fff'; ctx.font = '5px "Press Start 2P", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HP '+Math.ceil(p.hp)+'/'+p.maxHp, 7, 18);

  ctx.fillStyle = '#001144'; ctx.fillRect(90, 5, hpW, 6);
  ctx.fillStyle = '#2255cc'; ctx.fillRect(90, 5, hpW*(p.mp/p.maxMp), 6);
  ctx.fillStyle = '#aaaaff'; ctx.fillText('MP '+Math.floor(p.mp)+'/'+p.maxMp, 91, 18);

  ctx.fillStyle = '#f0c040'; ctx.textAlign = 'right';
  ctx.fillText('💰'+p.gold, LOGICAL_W-4, 15);
  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('FL1 · '+G.overworld.npcs.filter(n=>!n.defeated).length+' enemies left', LOGICAL_W-4, 22);

  // Controls hint
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, LOGICAL_H-14, LOGICAL_W, 14);
  ctx.fillStyle = '#888888'; ctx.textAlign = 'center';
  ctx.fillText('WASD: move  ·  walk into enemies to fight', LOGICAL_W/2, LOGICAL_H-4);
}

// ============================================================
// BATTLE START / END
// ============================================================
function startBattle(npc) {
  G.battle.active = true;
  G.battle.sourceNpcId = npc.id;
  G.battle.returnX = G.player.x;
  G.battle.returnY = G.player.y;

  // Fade to black
  const fade = document.getElementById('canvas-fade');
  fade.style.transition = 'opacity 0.3s';
  fade.style.opacity = 1;

  setTimeout(() => {
    // Switch to battle phase
    G.phase = 'battle';

    // Position player in arena
    G.player.x = BATTLE_ARENA.playerSpawn.x;
    G.player.y = BATTLE_ARENA.playerSpawn.y;
    G.player.vx = 0; G.player.vy = 0;
    G.player.stoppedTimer = 0; G.player.attackTimer = 0;

    // Clear world combat arrays
    G.world.monsters = [];
    G.world.projectiles = [];
    G.world.particles = [];
    G.world.damageNumbers = [];
    G.world.shockwaves = [];

    // Spawn encounter
    const types = getBattleEncounter(npc.type);
    const area = BATTLE_ARENA.monsterSpawnArea;
    types.forEach((type, i) => {
      const mx = area.x + (i % 3) * (area.w / 3) + rng(10, 30);
      const my = area.y + Math.floor(i / 3) * 40 + rng(10, 20);
      spawnMonster(G, type, mx, my);
    });

    // Show mobile skill buttons in battle
    if (isMobile) {
      document.getElementById('skill-btn-container').classList.remove('hidden');
      updateSkillBtnLabels();
    }

    fade.style.opacity = 0;
  }, 350);
}

function endBattle(npcDefeated) {
  const fade = document.getElementById('canvas-fade');
  fade.style.transition = 'opacity 0.3s';
  fade.style.opacity = 1;

  // Show loot first (before transitioning back)
  showLootOverlay(() => {
    // After loot picked, finish transition
    fade.style.opacity = 1;
    setTimeout(() => {
      // Mark NPC defeated
      const npc = G.overworld.npcs.find(n => n.id === G.battle.sourceNpcId);
      if (npc) npc.defeated = true;

      // Was it the boss?
      const isBossDefeated = npc?.isBoss;

      // Restore player to overworld position
      G.player.x = G.battle.returnX;
      G.player.y = G.battle.returnY;
      G.player.stoppedTimer = 0;
      G.battle.active = false;

      G.world.monsters = [];
      G.world.projectiles = [];
      G.world.particles = [];
      G.world.damageNumbers = [];

      if (isMobile) document.getElementById('skill-btn-container').classList.add('hidden');

      if (isBossDefeated) {
        G.phase = 'gameover'; // temp; triggerVictory handles this
        fade.style.opacity = 0;
        triggerVictory();
        return;
      }

      G.phase = 'overworld';
      fade.style.opacity = 0;
    }, 350);
  });
}

// ============================================================
// BATTLE UPDATE
// ============================================================
function updateBattle(dt) {
  const p = G.player;

  if (G.shake.duration > 0) G.shake.duration -= dt;
  p.skills.forEach(s => { if (s.cooldownCurrent > 0) s.cooldownCurrent -= dt; });
  if (p.hitFlash > 0)   p.hitFlash   -= dt;
  if (p.invincible > 0) p.invincible -= dt;
  if (p.attackTimer > 0) p.attackTimer -= dt;

  p.mp = Math.min(p.maxMp, p.mp + MP_REGEN_RATE * dt / 1000);
  if (p.passiveRegen > 0) p.hp = Math.min(p.maxHp, p.hp + p.passiveRegen * dt / 1000);

  updateEffects(p, dt);
  updateBattlePlayer(dt);

  if (G.autobattle) autoPlayerAction();

  updateMonsters(dt);
  updateProjectiles(dt);
  updateParticles(dt);
  updateDamageNumbers(dt);
  updateShockwaves(dt);

  // Check all monsters dead
  if (G.world.monsters.filter(m => m.alive).length === 0 && !G._battleEnding) {
    G._battleEnding = true;
    setTimeout(() => {
      G._battleEnding = false;
      endBattle(true);
    }, 400);
  }

  if (p.hp <= 0) triggerGameOver();
  if (isMobile) updateSkillBtnLabels();
}

function updateBattlePlayer(dt) {
  const p = G.player;
  const dtS = dt / 1000;

  if (p.dashing) {
    p.dashing.timer += dt;
    p.vx = p.dashing.vx; p.vy = p.dashing.vy;
    if (p.dashing.timer >= p.dashing.duration) p.dashing = null;
  } else {
    const {dx, dy} = getInputDir();
    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      p.stoppedTimer = 0;
      let speedMult = 1;
      p.effects.forEach(e => {
        if (e.type === 'slow')    speedMult *= (1-e.value);
        if (e.type === 'spdBuff') speedMult *= (1+e.value);
      });
      const baseSpd = p.spd * 7 + 56;
      const mag = Math.sqrt(dx*dx + dy*dy) || 1;
      p.vx = (dx/mag) * baseSpd * speedMult;
      p.vy = (dy/mag) * baseSpd * speedMult;
      p.facing.x = dx/mag; p.facing.y = dy/mag;

      // Walk animation in battle
      p.walkTimer = (p.walkTimer||0) + dt;
      if (p.walkTimer > 150) { p.walkTimer = 0; p.walkFrame = 1-p.walkFrame; }
    } else {
      p.vx *= 0.1; p.vy *= 0.1;
      p.stoppedTimer += dt;
      p.walkFrame = 0;
    }
  }

  p.x += p.vx * dtS;
  p.y += p.vy * dtS;
  resolveArenaBounds(p);
  tryAutoAttack();
}

function resolveArenaBounds(entity) {
  const margin = BATTLE_ARENA.border + entity.r;
  entity.x = clamp(entity.x, margin, LOGICAL_W - margin);
  entity.y = clamp(entity.y, margin, LOGICAL_H - margin);
}

// ============================================================
// BATTLE RENDERING
// ============================================================
function renderBattle() {
  const shakeX = G.shake.duration > 0 ? (Math.random()-0.5)*G.shake.intensity*2 : 0;
  const shakeY = G.shake.duration > 0 ? (Math.random()-0.5)*G.shake.intensity*2 : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  renderBattleArena();
  renderShockwaves();
  renderProjectiles();
  renderBattleMonsters();
  renderBattlePlayer();
  renderParticles();
  renderDamageNumbers();

  ctx.restore();
  renderBattleHUD();
  if (isMobile) renderJoystick();
}

function renderBattleArena() {
  // Dark floor
  ctx.fillStyle = BATTLE_ARENA.floorColor;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Hex grid pattern on floor
  ctx.strokeStyle = '#1e1030';
  ctx.lineWidth = 1;
  const hexStep = 20;
  for (let gy = BATTLE_ARENA.border; gy < LOGICAL_H - BATTLE_ARENA.border; gy += hexStep) {
    for (let gx = BATTLE_ARENA.border; gx < LOGICAL_W - BATTLE_ARENA.border; gx += hexStep) {
      const offset = (Math.floor(gy/hexStep) % 2) * (hexStep/2);
      ctx.strokeRect(gx + offset, gy, hexStep*0.6, hexStep*0.6);
    }
  }

  // Stone border ring
  ctx.fillStyle = BATTLE_ARENA.borderColor;
  const b = BATTLE_ARENA.border;
  ctx.fillRect(0, 0, LOGICAL_W, b);
  ctx.fillRect(0, LOGICAL_H-b, LOGICAL_W, b);
  ctx.fillRect(0, 0, b, LOGICAL_H);
  ctx.fillRect(LOGICAL_W-b, 0, b, LOGICAL_H);

  // Border detail bricks
  ctx.fillStyle = BATTLE_ARENA.accentColor;
  for (let bx = b; bx < LOGICAL_W-b; bx += 24) {
    ctx.fillRect(bx, 2, 20, b-4);
    ctx.fillRect(bx, LOGICAL_H-b+2, 20, b-4);
  }
  for (let by = b; by < LOGICAL_H-b; by += 20) {
    ctx.fillRect(2, by, b-4, 16);
    ctx.fillRect(LOGICAL_W-b+2, by, b-4, 16);
  }

  // Corner ornaments
  const corners = [{x:b/2,y:b/2},{x:LOGICAL_W-b/2,y:b/2},{x:b/2,y:LOGICAL_H-b/2},{x:LOGICAL_W-b/2,y:LOGICAL_H-b/2}];
  corners.forEach(c => {
    ctx.fillStyle = '#6644aa';
    ctx.fillRect(c.x-6, c.y-6, 12, 12);
    ctx.fillStyle = '#aa88ff';
    ctx.fillRect(c.x-3, c.y-3, 6, 6);
  });

  // Torch particles (spawn periodically)
  BATTLE_ARENA.torches.forEach((torch, i) => {
    if (Math.random() < 0.3) {
      G.world.particles.push({
        x: torch.x + rng(-2,2), y: torch.y,
        vx: rng(-8,8), vy: rng(-25,-10),
        size: rng(2,4),
        color: Math.random() < 0.5 ? '#ff8800' : '#ffcc00',
        alpha: 1, lifetime: rng(200,500),
      });
    }
    // Torch glow
    const glow = ctx.createRadialGradient(torch.x, torch.y, 0, torch.x, torch.y, 20);
    glow.addColorStop(0, 'rgba(255,160,32,0.4)');
    glow.addColorStop(1, 'rgba(255,160,32,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(torch.x-20, torch.y-20, 40, 40);
  });

  // Vignette
  const vig = ctx.createRadialGradient(LOGICAL_W/2, LOGICAL_H/2, 80, LOGICAL_W/2, LOGICAL_H/2, 200);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
}

function renderBattlePlayer() {
  const p = G.player;
  if (p.invincible > 0 && Math.floor(p.invincible/100) % 2 === 0) return;

  const sx = Math.round(p.x - 16);
  const sy = Math.round(p.y - 24);

  if (p.hitFlash > 0) {
    // White flash: draw sprite then overlay white
    drawSprite(p.sprite, sx, sy, p.walkFrame, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(sx, sy, 32, 32);
  } else {
    drawSprite(p.sprite, sx, sy, p.walkFrame, 1);
  }

  // Status effect indicators
  const hasPoison = p.effects.some(e => e.type === 'poison');
  const hasBurn   = p.effects.some(e => e.type === 'burn');
  const hasBuff   = p.effects.some(e => e.type === 'atkBuff');
  if (hasPoison || hasBurn || hasBuff) {
    ctx.font = '8px serif';
    ctx.textAlign = 'center';
    ctx.fillText((hasBurn?'🔥':'')+(hasPoison?'☠':'')+(hasBuff?'💢':''), p.x, sy-2);
  }
}

function renderBattleMonsters() {
  G.world.monsters.forEach(m => {
    if (!m.alive && !m.dying) return;
    const alpha = m.dying ? (m.deathTimer/300) : 1;
    const sx = Math.round(m.x - 16);
    const sy = Math.round(m.y - 24);
    const spriteName = MONSTERS_DEF[m.type]?.sprite || 'slime';

    if (m.hitFlash > 0) {
      drawSprite(spriteName, sx, sy, 0, alpha);
      ctx.globalAlpha = alpha * 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 32, 32);
      ctx.globalAlpha = 1;
    } else {
      drawSprite(spriteName, sx, sy, 0, alpha);
    }

    if (!m.dying) {
      // HP bar
      const bw = 32, bh = 3;
      const bx = m.x - bw/2, by = sy - 4;
      ctx.fillStyle = '#440000'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = m.hp/m.maxHp > 0.5 ? '#44cc44' : m.hp/m.maxHp > 0.25 ? '#cccc44' : '#cc4444';
      ctx.fillRect(bx, by, bw*(m.hp/m.maxHp), bh);

      if (m.isBoss) {
        ctx.fillStyle = '#ffdddd';
        ctx.font = '5px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(m.name, m.x, sy - 6);
      }
    }
  });
}

// ============================================================
// AUTO-ATTACK + SKILLS
// ============================================================
function tryAutoAttack() {
  const p = G.player;
  if (p.stoppedTimer < AUTO_ATTACK_DELAY) return;
  if (p.attackTimer > 0) return;
  const target = nearestMonster(G);
  if (!target) return;
  const angle = Math.atan2(target.y - p.y, target.x - p.x);
  const onHit = [...(p.onHitEffects||[])];
  if (p.envenomStacks > 0) { onHit.push({type:'poison',value:5,remainingMs:4000}); p.envenomStacks--; }
  fireProjectile(G, {
    x:p.x, y:p.y,
    vx:Math.cos(angle)*240, vy:Math.sin(angle)*240,
    r:4, damage:calcPlayerDmg(p),
    owner:'player', color:'#f0c040', glowColor:'#ffe080',
    lifetime:1800, onHitEffects:onHit,
    piercing:!!(p.weapon?.piercing),
  });
  const baseRate = 1000 - clamp(p.spd*15, 0, 750);
  p.attackTimer = baseRate;
}

function calcPlayerDmg(p) {
  let atk = p.atk;
  p.effects.forEach(e => { if (e.type === 'atkBuff') atk *= (1+e.value); });
  const isCrit = Math.random() < p.crit;
  return {value: Math.floor(atk*(0.9+Math.random()*0.2)*(isCrit?2:1)), isCrit};
}

function takeDamage(G, amount) {
  const p = G.player;
  if (p.invincible > 0 || p.effects.some(e => e.type === 'invincible')) return;
  const reduced = Math.max(1, Math.floor(amount - p.def*0.5));
  p.hp -= reduced;
  p.hitFlash = 80; p.invincible = INV_FRAMES;
  spawnDamageNumber(G, p.x, p.y-10, reduced, '#ff4444');
  screenShake(G, 200, 3);
  if (p.thorns > 0) {
    G.world.monsters.forEach(m => {
      if (!m.alive) return;
      if (dist(p.x,p.y,m.x,m.y)<50) monsterTakeDamage(G,m,Math.floor(amount*p.thorns));
    });
  }
}

function activateSkill(idx) {
  if (G.phase !== 'battle') return;
  const p = G.player, sk = p.skills[idx];
  if (!sk || sk.cooldownCurrent > 0 || p.mp < sk.mpCost) return;
  p.mp -= sk.mpCost;
  sk.cooldownCurrent = sk.cooldownMax;
  sk.activate(G);
}

function toggleAutobattle() { G.autobattle = !G.autobattle; }
function autoPlayerAction() {
  G.player.skills.forEach((_,i) => activateSkill(i));
}

// ============================================================
// MONSTERS
// ============================================================
function spawnMonster(G, type, x, y) {
  const def = MONSTERS_DEF[type];
  if (!def) return;
  const scale = 1 + (G.overworld?.floor||1-1)*0.18;
  G.world.monsters.push({
    id: Math.random(), type,
    x, y, vx:0, vy:0, r:def.r,
    hp:Math.floor(def.hp*scale), maxHp:Math.floor(def.hp*scale),
    atk:Math.floor(def.atk*scale), def:def.def, spd:def.spd,
    name:def.name, color:def.color,
    aiType:def.aiType, aiTimer:rng(0,500),
    attackTimer:rng(0, def.attackRate||1000),
    attackRate:def.attackRate||1200,
    projectileType:def.projectileType,
    effects:[], hitFlash:0,
    alive:true, dying:false, deathTimer:0,
    gold:def.gold, xp:def.xp,
    isBoss:def.isBoss||false, phase2:false,
  });
}

function updateMonsters(dt) {
  G.world.monsters.forEach(m => {
    // BUG FIX: check dying before alive
    if (m.dying) {
      m.deathTimer -= dt;
      if (m.deathTimer <= 0) m.alive = false;
      return;
    }
    if (!m.alive) return;

    if (m.hitFlash > 0) m.hitFlash -= dt;
    updateEffects(m, dt);
    if (!m.alive) return; // may have died from burn/poison

    if (m.isBoss && !m.phase2 && m.hp <= m.maxHp*0.5) {
      m.phase2 = true;
      m.atk = Math.floor(m.atk*1.4);
      m.spd = Math.floor(m.spd*1.3);
      m.attackRate = Math.floor(m.attackRate*0.65);
      spawnDamageNumber(G, m.x, m.y-20, 'PHASE 2!', '#ff0000');
      screenShake(G, 500, 6);
    }

    const stunned = m.effects.some(e => e.type === 'stun');
    if (stunned) return;

    let speedMult = 1;
    m.effects.forEach(e => { if (e.type==='slow') speedMult *= (1-e.value); });

    updateMonsterAI(m, dt, speedMult);

    m.x += m.vx * dt/1000;
    m.y += m.vy * dt/1000;
    resolveArenaBounds(m);
  });
  G.world.monsters = G.world.monsters.filter(m => m.alive);
}

function updateMonsterAI(m, dt, speedMult) {
  const p = G.player;
  const dx = p.x-m.x, dy = p.y-m.y;
  const d = Math.sqrt(dx*dx+dy*dy)||1;
  const nx = dx/d, ny = dy/d;
  m.aiTimer -= dt;
  if (m.attackTimer > 0) m.attackTimer -= dt;
  const spd = m.spd * speedMult;

  switch (m.aiType) {
    case 'chaser':
      m.vx = nx*spd; m.vy = ny*spd;
      if (m.attackTimer<=0 && d < m.r+p.r+4) doMeleeAttack(m);
      break;
    case 'rusher':
      if (m.aiTimer <= 0) {
        m.aiTimer = rng(800,1600);
        if (d < 180) { m.vx = nx*spd*2.2; m.vy = ny*spd*2.2; }
        else { m.vx *= 0.3; m.vy *= 0.3; }
      }
      if (m.attackTimer<=0 && d < m.r+p.r+4) doMeleeAttack(m);
      break;
    case 'circler': {
      const perp = {x:-ny, y:nx};
      m.vx = nx*spd*0.4 + perp.x*spd*0.9;
      m.vy = ny*spd*0.4 + perp.y*spd*0.9;
      if (m.attackTimer<=0 && m.projectileType) { doRangedAttack(m); m.attackTimer=m.attackRate; }
      break;
    }
    case 'shooter':
      if (d < 100) { m.vx=-nx*spd*0.6; m.vy=-ny*spd*0.6; }
      else if (d > 160) { m.vx=nx*spd*0.5; m.vy=ny*spd*0.5; }
      else { m.vx*=0.8; m.vy*=0.8; }
      if (m.attackTimer<=0 && m.projectileType) { doRangedAttack(m); m.attackTimer=m.attackRate; }
      break;
    case 'stationary':
      m.vx=0; m.vy=0;
      if (m.attackTimer<=0 && m.projectileType) { doRangedAttack(m); m.attackTimer=m.attackRate; }
      break;
    case 'boss_skeleton':
      m.vx=nx*spd; m.vy=ny*spd;
      if (m.attackTimer<=0) { doRangedAttack(m); m.attackTimer=m.attackRate; }
      if (m.phase2 && m.aiTimer<=0) {
        m.aiTimer=rng(2000,4000);
        // Dash burst
        m.vx=nx*spd*3; m.vy=ny*spd*3;
      }
      break;
    default:
      m.vx=nx*spd; m.vy=ny*spd;
  }
}

function doMeleeAttack(m) {
  takeDamage(G, m.atk);
  m.attackTimer = m.attackRate||1200;
}

function doRangedAttack(m) {
  const p = G.player;
  const dx=p.x-m.x, dy=p.y-m.y, d=Math.sqrt(dx*dx+dy*dy)||1;
  const nx=dx/d, ny=dy/d;
  const speed = 130 + m.spd*0.5;
  const baseDmg = Math.max(1, m.atk - Math.floor(G.player.def*0.3));

  switch (m.projectileType) {
    case 'basic':
      fireProjectile(G,{x:m.x,y:m.y,vx:nx*speed,vy:ny*speed,r:4,damage:baseDmg,owner:'monster',color:'#ff4444',glowColor:'#ff8888',lifetime:2000});
      break;
    case 'spread':
      [-0.3,0,0.3].forEach(offset => {
        const a = Math.atan2(ny,nx)+offset;
        fireProjectile(G,{x:m.x,y:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:4,damage:Math.floor(baseDmg*0.7),owner:'monster',color:'#ff6688',glowColor:'#ff99aa',lifetime:1800});
      });
      break;
    case 'tracking':
      fireProjectile(G,{x:m.x,y:m.y,vx:nx*speed*0.8,vy:ny*speed*0.8,r:5,damage:baseDmg,owner:'monster',color:'#cc44ff',glowColor:'#dd88ff',lifetime:2500,tracking:true,trackTarget:'player'});
      break;
  }
}

function monsterTakeDamage(G, m, dmgInput, isCritOverride) {
  const dmgObj = typeof dmgInput==='object' ? dmgInput : {value:dmgInput, isCrit:isCritOverride||false};
  const reduced = Math.max(1, Math.floor(dmgObj.value - m.def*0.3));
  m.hp -= reduced;
  m.hitFlash = 80;
  spawnDamageNumber(G, m.x, m.y-m.r-4, reduced, dmgObj.isCrit?'#ffffff':'#ffdd44', dmgObj.isCrit);
  if (G.player.lifeSteal > 0) {
    const heal = Math.floor(reduced*G.player.lifeSteal);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp+heal);
    if (heal > 0) spawnDamageNumber(G, G.player.x, G.player.y-10, '+'+heal, '#44ff88');
  }
  if (m.hp <= 0 && !m.dying) killMonster(G, m);
}

function killMonster(G, m) {
  m.dying = true; m.deathTimer = 300;
  const p = G.player;
  const goldAmt = Math.floor(rng(m.gold[0], m.gold[1]));
  p.gold += goldAmt; p.kills++; p.score += m.xp;
  if (p.killStack) { p.killStackCount++; p.atk = p.baseAtk + p.killStackCount; }
  spawnDeathBurst(G, m);
  if (goldAmt > 0) spawnDamageNumber(G, m.x, m.y, '+'+goldAmt+'💰', '#f0c040');
}

// ============================================================
// PROJECTILES
// ============================================================
function fireProjectile(G, opts) {
  G.world.projectiles.push({
    id:Math.random(), x:opts.x, y:opts.y,
    vx:opts.vx, vy:opts.vy, r:opts.r||4,
    damage:opts.damage, owner:opts.owner,
    color:opts.color||'#fff', glowColor:opts.glowColor||opts.color||'#fff',
    trail:[], lifetime:opts.lifetime||2000,
    onHitEffects:opts.onHitEffects||[],
    alive:true, piercing:opts.piercing||false,
    tracking:opts.tracking||false, trackTarget:opts.trackTarget||null,
  });
}

function updateProjectiles(dt) {
  const W = G.world, p = G.player;
  W.projectiles.forEach(proj => {
    if (!proj.alive) return;
    if (proj.tracking && proj.trackTarget==='player') {
      const dx=p.x-proj.x, dy=p.y-proj.y, d=Math.sqrt(dx*dx+dy*dy)||1;
      const turn = 80*dt/1000;
      proj.vx += (dx/d)*turn*60; proj.vy += (dy/d)*turn*60;
      const spd=Math.sqrt(proj.vx*proj.vx+proj.vy*proj.vy);
      if (spd>160) { proj.vx=proj.vx/spd*160; proj.vy=proj.vy/spd*160; }
    }
    proj.trail.push({x:proj.x, y:proj.y});
    if (proj.trail.length > 6) proj.trail.shift();
    proj.x += proj.vx*dt/1000; proj.y += proj.vy*dt/1000;
    proj.lifetime -= dt;
    if (proj.lifetime<=0) { proj.alive=false; return; }

    // Arena bounds
    const b = BATTLE_ARENA.border;
    if (proj.x<b||proj.x>LOGICAL_W-b||proj.y<b||proj.y>LOGICAL_H-b) { proj.alive=false; return; }

    if (proj.owner==='player') {
      W.monsters.forEach(m => {
        if (!m.alive||m.dying) return;
        if (circleCircle(proj,m)) {
          const dmg = typeof proj.damage==='object' ? proj.damage : {value:proj.damage, isCrit:false};
          monsterTakeDamage(G,m,dmg);
          proj.onHitEffects.forEach(eff => addEffect(m,{...eff}));
          spawnHitParticles(G,proj.x,proj.y,proj.color,4);
          if (!proj.piercing) proj.alive=false;
        }
      });
    } else {
      if (circleCircle(proj,p)) {
        takeDamage(G, typeof proj.damage==='number' ? proj.damage : 5);
        spawnHitParticles(G,proj.x,proj.y,proj.color,4);
        proj.alive=false;
      }
    }
  });
  W.projectiles = W.projectiles.filter(pr => pr.alive);
}

// ============================================================
// EFFECTS
// ============================================================
function addEffect(entity, eff) {
  const ex = entity.effects.find(e => e.type===eff.type);
  if (ex) ex.remainingMs = Math.max(ex.remainingMs, eff.remainingMs);
  else entity.effects.push({...eff});
}

function updateEffects(entity, dt) {
  entity.effects.forEach(e => {
    e.remainingMs -= dt;
    if (e.type==='burn'||e.type==='poison') {
      e._tick = (e._tick||0)+dt;
      if (e._tick>=500) {
        e._tick -= 500;
        if (entity===G.player) {
          G.player.hp -= e.value;
          spawnDamageNumber(G,G.player.x,G.player.y-10,e.value,e.type==='burn'?'#ff6600':'#44ff00');
        } else {
          entity.hp -= e.value;
          if (entity.hp<=0 && !entity.dying) killMonster(G,entity);
          spawnDamageNumber(G,entity.x,entity.y-entity.r,e.value,e.type==='burn'?'#ff6600':'#44ff00');
        }
      }
    }
  });
  entity.effects = entity.effects.filter(e => e.remainingMs>0);
}

// ============================================================
// PARTICLES + DAMAGE NUMBERS
// ============================================================
function spawnDeathBurst(G, entity) {
  for (let i=0;i<8;i++) {
    const a=(i/8)*Math.PI*2;
    G.world.particles.push({
      x:entity.x, y:entity.y,
      vx:Math.cos(a)*rng(30,80), vy:Math.sin(a)*rng(30,80)-20,
      size:rng(3,7), color:entity.color, alpha:1, lifetime:rng(300,500),
    });
  }
}

function spawnHitParticles(G, x, y, color, count) {
  for (let i=0;i<count;i++) {
    G.world.particles.push({x,y,vx:rng(-60,60),vy:rng(-60,60),size:rng(2,4),color,alpha:1,lifetime:250});
  }
}

function spawnDamageNumber(G, x, y, value, color, isCrit) {
  G.world.damageNumbers.push({x,y,value:String(value),color:color||'#ffdd44',alpha:1,lifetime:900,vy:-35,isCrit:!!isCrit});
}

function updateParticles(dt) {
  G.world.particles.forEach(p => {
    p.x+=p.vx*dt/1000; p.y+=p.vy*dt/1000;
    p.vy+=60*dt/1000; p.alpha-=dt/p.lifetime; p.lifetime-=dt;
  });
  G.world.particles = G.world.particles.filter(p=>p.lifetime>0);
}

function updateDamageNumbers(dt) {
  G.world.damageNumbers.forEach(n => {
    n.y+=n.vy*dt/1000; n.alpha-=dt/n.lifetime; n.lifetime-=dt;
  });
  G.world.damageNumbers = G.world.damageNumbers.filter(n=>n.lifetime>0);
}

function updateShockwaves(dt) {
  if (!G.world.shockwaves) return;
  G.world.shockwaves.forEach(s => { s.r+=(s.maxR/400)*dt; s.alpha-=dt/400; });
  G.world.shockwaves = G.world.shockwaves.filter(s=>s.alpha>0);
}

function screenShake(G, duration, intensity) {
  G.shake.duration  = Math.max(G.shake.duration, duration);
  G.shake.intensity = Math.max(G.shake.intensity, intensity);
}

// ============================================================
// SHARED RENDERING HELPERS
// ============================================================
function renderProjectiles() {
  G.world.projectiles.forEach(proj => {
    if (!proj.alive) return;
    proj.trail.forEach((pt,i) => {
      ctx.globalAlpha = (i/proj.trail.length)*0.5;
      ctx.fillStyle = proj.color;
      const ts = proj.r*0.6;
      ctx.fillRect(pt.x-ts/2, pt.y-ts/2, ts, ts);
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = proj.color;
    ctx.fillRect(proj.x-proj.r, proj.y-proj.r, proj.r*2, proj.r*2);
    ctx.fillStyle = proj.glowColor||'#ffffff';
    ctx.fillRect(proj.x-1, proj.y-1, 2, 2);
  });
  ctx.globalAlpha = 1;
}

function renderParticles() {
  G.world.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x-p.size/2, p.y-p.size/2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
}

function renderDamageNumbers() {
  G.world.damageNumbers.forEach(n => {
    ctx.globalAlpha = Math.max(0, n.alpha);
    ctx.font = n.isCrit ? 'bold 9px "Press Start 2P",monospace' : '7px "Press Start 2P",monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color;
    ctx.fillText(n.value, n.x, n.y);
  });
  ctx.globalAlpha = 1;
}

function renderShockwaves() {
  if (!G.world.shockwaves) return;
  G.world.shockwaves.forEach(s => {
    ctx.globalAlpha = s.alpha*0.6;
    ctx.strokeStyle = s.color||'#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

// ============================================================
// BATTLE HUD
// ============================================================
function renderBattleHUD() {
  const p = G.player;
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, LOGICAL_W, 28);

  const hpW = 90;
  ctx.fillStyle = '#440000'; ctx.fillRect(6, 6, hpW, 7);
  ctx.fillStyle = '#cc2222'; ctx.fillRect(6, 6, hpW*(p.hp/p.maxHp), 7);
  ctx.fillStyle = '#ff4444'; ctx.fillRect(6, 6, Math.min(hpW*(p.hp/p.maxHp),hpW), 1);
  ctx.fillStyle = '#fff'; ctx.font = '5px "Press Start 2P",monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HP '+Math.ceil(p.hp)+'/'+p.maxHp, 7, 20);

  const mpX = 102;
  ctx.fillStyle = '#001144'; ctx.fillRect(mpX, 6, hpW, 7);
  ctx.fillStyle = '#2255cc'; ctx.fillRect(mpX, 6, hpW*(p.mp/p.maxMp), 7);
  ctx.fillStyle = '#aaaaff'; ctx.fillText('MP '+Math.floor(p.mp)+'/'+p.maxMp, mpX+1, 20);

  ctx.fillStyle = '#f0c040'; ctx.textAlign = 'center';
  ctx.font = '5px "Press Start 2P",monospace';
  ctx.fillText('BATTLE', LOGICAL_W/2, 11);
  ctx.fillStyle = '#cccccc'; ctx.fillText('💰'+p.gold, LOGICAL_W/2, 22);

  renderSkillSlots();

  if (G.autobattle) {
    ctx.fillStyle = '#44ff44'; ctx.textAlign = 'right';
    ctx.fillText('AUTO', LOGICAL_W-4, 22);
  }
}

function renderSkillSlots() {
  const p = G.player;
  const slotW=28, slotH=18, startX=LOGICAL_W-94, startY=4;
  p.skills.forEach((sk,i) => {
    const x = startX + i*(slotW+2);
    const isReady = sk.cooldownCurrent<=0 && p.mp>=sk.mpCost;
    ctx.fillStyle = isReady ? '#1a2a1a' : '#1a1a1a';
    ctx.fillRect(x, startY, slotW, slotH);
    ctx.strokeStyle = isReady ? '#44cc44' : '#555555';
    ctx.lineWidth = 1; ctx.strokeRect(x, startY, slotW, slotH);
    if (sk.cooldownCurrent > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, startY, slotW, Math.floor(slotH*(sk.cooldownCurrent/sk.cooldownMax)));
    }
    ctx.font = '5px "Press Start 2P",monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isReady ? '#aaffaa' : '#555555';
    ctx.fillText((i+1)+':'+sk.emoji, x+slotW/2, startY+11);
  });
}

function renderJoystick() {
  if (!touch.active) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = LOGICAL_W/rect.width, scaleY = LOGICAL_H/rect.height;
  const jx = (touch.startX - rect.left)*scaleX;
  const jy = (touch.startY - rect.top)*scaleY;
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(jx, jy, 30, 0, Math.PI*2); ctx.stroke();
  const mag = Math.sqrt(touch.dx*touch.dx+touch.dy*touch.dy);
  const clamped = Math.min(mag,40);
  const angle = Math.atan2(touch.dy,touch.dx);
  ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(jx+Math.cos(angle)*clamped*scaleX, jy+Math.sin(angle)*clamped*scaleY, 12, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

// ============================================================
// LOOT SYSTEM
// ============================================================
const RARITY_WEIGHTS = {common:50, uncommon:30, rare:15, epic:4, legendary:1};

function pickLootItems(count) {
  const total = Object.values(RARITY_WEIGHTS).reduce((a,b)=>a+b,0);
  const result=[], used=new Set();
  for (let i=0;i<count*10&&result.length<count;i++) {
    let roll = Math.random()*total, rarity='common';
    for (const [r,w] of Object.entries(RARITY_WEIGHTS)) { roll-=w; if(roll<=0){rarity=r;break;} }
    const pool = ITEMS.filter(it=>it.rarity===rarity&&!used.has(it.id));
    if (!pool.length) continue;
    const item = pool[rngInt(0,pool.length-1)];
    used.add(item.id); result.push(item);
  }
  return result;
}

// callback is called after player picks (or skips) loot
function showLootOverlay(onDone) {
  const items = pickLootItems(3);
  const container = document.getElementById('loot-cards');
  container.innerHTML = '';
  items.forEach(item => {
    const card = document.createElement('div');
    card.className = `loot-card rarity-${item.rarity}`;
    card.innerHTML = `<div class="loot-icon">${item.emoji}</div><div class="loot-name">${item.name}</div><div class="loot-type">${item.type.toUpperCase()} · ${item.rarity.toUpperCase()}</div><div class="loot-effect">${item.effect}</div>`;
    card.onclick = () => { equipItem(G.player, item); hideOverlays(); onDone?.(); };
    container.appendChild(card);
  });
  // Patch skip button
  const skipBtn = document.querySelector('#loot-overlay .btn');
  if (skipBtn) skipBtn.onclick = () => { hideOverlays(); onDone?.(); };
  showOverlay('loot-overlay');
}

function skipLoot() { /* handled by showLootOverlay's skip btn patch */ }

// ============================================================
// SHOP / REST (kept for future use, can trigger from overworld interactables)
// ============================================================
function showShop() {
  const p = G.player;
  document.getElementById('shop-player-gold').textContent = p.gold;
  const container = document.getElementById('shop-items');
  container.innerHTML = '';
  SHOP_CATALOG.slice(0,7).forEach(entry => {
    const item = ITEMS.find(it=>it.id===entry.itemId);
    if (!item) return;
    const div = document.createElement('div');
    div.className = 'shop-item';
    div.innerHTML = `<div class="shop-item-icon">${item.emoji}</div><div class="shop-item-name">${item.name}</div><div class="shop-item-effect">${item.effect}</div><div class="shop-item-price">💰 ${entry.price}</div>`;
    div.onclick = () => {
      if (p.gold >= entry.price) {
        p.gold -= entry.price; equipItem(p, item);
        div.classList.add('sold-out'); div.onclick=null;
        document.getElementById('shop-player-gold').textContent = p.gold;
      }
    };
    container.appendChild(div);
  });
  showOverlay('shop-overlay');
}

function leaveShop() { hideOverlays(); }

function showRest() { document.getElementById('rest-message').textContent=''; showOverlay('rest-overlay'); }
function restAction(action) {
  const p=G.player, msg=document.getElementById('rest-message');
  if (action==='heal') { const h=Math.floor(p.maxHp*0.35); p.hp=Math.min(p.maxHp,p.hp+h); msg.textContent='Healed '+h+' HP!'; }
  else if (action==='upgrade') {
    if (p.weapon) { p.atk+=4; p.baseAtk+=4; msg.textContent='+4 ATK!'; }
    else { p.def+=4; msg.textContent='+4 DEF!'; }
  }
}
function leaveRest() { hideOverlays(); }

// ============================================================
// ITEM EQUIPMENT
// ============================================================
function equipItem(p, item) {
  if (item.type==='consumable') {
    if (item.heal)       p.hp = Math.min(p.maxHp, p.hp+item.heal);
    if (item.mpRestore)  p.mp = Math.min(p.maxMp, p.mp+item.mpRestore);
    return;
  }
  if (item.type==='weapon') { if(p.weapon) removeItemEffect(p,p.weapon); p.weapon=item; applyItemEffect(p,item); }
  else if (item.type==='armor') { if(p.armor) removeItemEffect(p,p.armor); p.armor=item; applyItemEffect(p,item); }
  else if (item.type==='relic') { p.relics.push(item); applyItemEffect(p,item); }
}

function applyItemEffect(p, item) {
  if (item.atk)   p.atk   += item.atk;
  if (item.def)   p.def   += item.def;
  if (item.spd)   p.spd   += item.spd;
  if (item.crit)  p.crit  += item.crit;
  if (item.maxHp) { p.maxHp += item.maxHp; p.hp += item.maxHp; }
  if (item.maxMp) { p.maxMp += item.maxMp; p.mp += item.maxMp; }
  if (item.lifeSteal)   p.lifeSteal   += item.lifeSteal;
  if (item.thorns)      p.thorns      += item.thorns;
  if (item.passiveRegen) p.passiveRegen += item.passiveRegen;
  if (item.killStack)   p.killStack    = true;
  if (item.onHit)  p.onHitEffects = [...(p.onHitEffects||[]),...item.onHit];
  if (item.piercing && p.weapon) p.weapon.piercing = true;
}

function removeItemEffect(p, item) {
  if (item.atk)   p.atk   -= item.atk;
  if (item.def)   p.def   -= item.def;
  if (item.spd)   p.spd   -= item.spd;
  if (item.crit)  p.crit  -= item.crit;
  if (item.maxHp) { p.maxHp -= item.maxHp; p.hp = Math.min(p.hp, p.maxHp); }
  if (item.maxMp) { p.maxMp -= item.maxMp; p.mp = Math.min(p.mp, p.maxMp); }
  if (item.lifeSteal)    p.lifeSteal    -= item.lifeSteal;
  if (item.thorns)       p.thorns       -= item.thorns;
  if (item.passiveRegen) p.passiveRegen -= item.passiveRegen;
}

// ============================================================
// GAME OVER / VICTORY
// ============================================================
function triggerGameOver() {
  G.phase = 'gameover';
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame=null; }
  saveHighscore(G.player.score, G.player.class, G.overworld?.floor||1);
  document.getElementById('gameover-stats').innerHTML = buildEndStats();
  document.getElementById('skill-btn-container').classList.add('hidden');
  hideOverlays();
  showScreen('gameover-screen');
}

function triggerVictory() {
  G.phase = 'victory';
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame=null; }
  G.player.score += 5000;
  saveHighscore(G.player.score, G.player.class, G.overworld?.floor||1);
  document.getElementById('victory-stats').innerHTML = buildEndStats();
  document.getElementById('skill-btn-container').classList.add('hidden');
  hideOverlays();
  showScreen('victory-screen');
}

function buildEndStats() {
  const p = G.player;
  return `<div>CLASS: ${p.name}</div><div>KILLS: ${p.kills}</div><div>GOLD: ${p.gold}</div><div>SCORE: ${p.score}</div><div>ATK: ${p.atk} DEF: ${p.def}</div>`;
}

// ============================================================
// HIGHSCORES
// ============================================================
function saveHighscore(score, cls, floor) {
  const scores = JSON.parse(localStorage.getItem('md_scores')||'[]');
  scores.push({score,cls,floor,date:new Date().toLocaleDateString()});
  scores.sort((a,b)=>b.score-a.score); scores.splice(10);
  localStorage.setItem('md_scores', JSON.stringify(scores));
}

function renderHighscores() {
  const scores = JSON.parse(localStorage.getItem('md_scores')||'[]');
  if (!scores.length) return '<p style="font-size:0.5rem;color:#888">No scores yet!</p>';
  return scores.map((s,i)=>`<div style="font-size:0.45rem;line-height:2">${i+1}. ${s.cls?.toUpperCase()} · ${s.score}pts · ${s.date}</div>`).join('');
}

// ============================================================
// MOBILE SKILL BUTTONS
// ============================================================
function updateSkillBtnLabels() {
  if (!G.player) return;
  G.player.skills.forEach((sk,i) => {
    const btn = document.getElementById('skill-btn-'+i);
    if (!btn) return;
    btn.innerHTML = `${sk.emoji}<br>${sk.name.split(' ')[0]}`;
    btn.classList.toggle('on-cooldown', sk.cooldownCurrent>0);
  });
}

// ============================================================
// COLLISION
// ============================================================
function circleCircle(a, b) {
  const dx=a.x-b.x, dy=a.y-b.y;
  return dx*dx+dy*dy < (a.r+b.r)*(a.r+b.r);
}

// ============================================================
// UTILS
// ============================================================
function nearestMonster(G) {
  const p = G.player;
  let nearest=null, nearestD=Infinity;
  G.world.monsters.forEach(m => {
    if (!m.alive||m.dying) return;
    const d=dist(p.x,p.y,m.x,m.y);
    if (d<nearestD) { nearestD=d; nearest=m; }
  });
  return nearest;
}

function dist(x1,y1,x2,y2) { const dx=x1-x2,dy=y1-y2; return Math.sqrt(dx*dx+dy*dy); }
function rng(min,max) { return min+Math.random()*(max-min); }
function rngInt(min,max) { return Math.floor(rng(min,max+1)); }
function clamp(val,min,max) { return Math.max(min,Math.min(max,val)); }
