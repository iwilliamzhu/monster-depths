'use strict';

// ============================================================
// DATA
// ============================================================

const CLASSES = {
  warrior: { name:'Warrior', emoji:'⚔️', hp:120, mp:40,  atk:15, def:10, spd:8,  crit:0.08 },
  mage:    { name:'Mage',    emoji:'🔮', hp:70,  mp:100, atk:22, def:4,  spd:10, crit:0.12 },
  rogue:   { name:'Rogue',   emoji:'🗡️', hp:90,  mp:60,  atk:18, def:6,  spd:16, crit:0.20 },
};

const SKILLS = {
  warrior: [
    { name:'Shield Bash', emoji:'🛡️', cost:8,  desc:'100% ATK + stun 1 turn',
      use(G){ const d=calcDmg(G.player,G.combat.monster,1,false); dealToMonster(d); addFx(G.combat.monster,'stun',0,1); return `Shield Bash! ${d} dmg + stunned!`; }},
    { name:'Berserker',   emoji:'💢', cost:12, desc:'+50% ATK for 3 turns',
      use(G){ addFx(G.player,'atk_up',Math.floor(G.player.atk*0.5),3); return `Berserker rage! ATK surges!`; }},
    { name:'War Cry',     emoji:'📣', cost:15, desc:'+8 DEF 5 turns, heal 20 HP',
      use(G){ addFx(G.player,'def_up',8,5); const h=20; G.player.hp=Math.min(G.player.maxHp,G.player.hp+h); return `War Cry! DEF up + healed ${h}!`; }},
  ],
  mage: [
    { name:'Fireball',     emoji:'🔥', cost:15, desc:'150% magic dmg + burn',
      use(G){ const d=calcDmg(G.player,G.combat.monster,1.5,true); dealToMonster(d); addFx(G.combat.monster,'burn',8,3); return `Fireball! ${d} magic dmg! Burning!`; }},
    { name:'Ice Lance',    emoji:'❄️', cost:12, desc:'120% magic dmg + slow',
      use(G){ const d=calcDmg(G.player,G.combat.monster,1.2,true); dealToMonster(d); addFx(G.combat.monster,'slow',5,2); return `Ice Lance! ${d} magic dmg! Slowed!`; }},
    { name:'Arcane Surge', emoji:'✨', cost:25, desc:'250% magic dmg',
      use(G){ const d=calcDmg(G.player,G.combat.monster,2.5,true); dealToMonster(d); return `ARCANE SURGE! ${d} MASSIVE magic dmg!`; }},
  ],
  rogue: [
    { name:'Backstab',   emoji:'🗡️', cost:10, desc:'200% ATK, guaranteed crit',
      use(G){ const d=calcDmg(G.player,G.combat.monster,2,false,true); dealToMonster(d); return `Backstab! CRITICAL! ${d} dmg!`; }},
    { name:'Smoke Bomb', emoji:'💨', cost:8,  desc:'Dodge next attack + +5 SPD',
      use(G){ addFx(G.player,'dodge',0,1); addFx(G.player,'spd_up',5,2); return `Smoke Bomb! Will dodge next attack!`; }},
    { name:'Envenom',    emoji:'☠️', cost:12, desc:'80% ATK + heavy poison',
      use(G){ const d=calcDmg(G.player,G.combat.monster,0.8,false); dealToMonster(d); addFx(G.combat.monster,'poison',14,4); return `Envenom! ${d} dmg + heavy poison!`; }},
  ],
};

const MONSTERS = {
  1: [
    { id:'slime',  name:'Green Slime',  emoji:'🟢', hp:30, atk:5,  def:1,  spd:3,  xp:10, gold:[3,8],    ai:'split' },
    { id:'goblin', name:'Goblin',       emoji:'👺', hp:35, atk:7,  def:2,  spd:9,  xp:12, gold:[5,12],   ai:'steal' },
    { id:'rat',    name:'Giant Rat',    emoji:'🐀', hp:24, atk:6,  def:1,  spd:11, xp:8,  gold:[2,6],    ai:'basic' },
    { id:'bat',    name:'Cave Bat',     emoji:'🦇', hp:22, atk:5,  def:0,  spd:14, xp:9,  gold:[2,7],    ai:'basic' },
    { id:'shroom', name:'Spore Shroom', emoji:'🍄', hp:40, atk:4,  def:3,  spd:2,  xp:11, gold:[4,9],    ai:'poison_spray' },
  ],
  2: [
    { id:'wolf',    name:'Forest Wolf',  emoji:'🐺', hp:55, atk:12, def:3,  spd:13, xp:20, gold:[8,15],  ai:'howl' },
    { id:'skeleton',name:'Skeleton',     emoji:'💀', hp:50, atk:10, def:5,  spd:8,  xp:18, gold:[10,18], ai:'bone_throw', immunities:['poison'] },
    { id:'orc',     name:'Orc Warrior',  emoji:'👹', hp:70, atk:14, def:6,  spd:7,  xp:22, gold:[12,20], ai:'rage' },
    { id:'spider',  name:'Giant Spider', emoji:'🕷️', hp:45, atk:9,  def:2,  spd:12, xp:20, gold:[8,14],  ai:'web_venom' },
    { id:'lizard',  name:'Lizardman',    emoji:'🦎', hp:62, atk:11, def:8,  spd:7,  xp:21, gold:[10,16], ai:'regen', regen:5 },
  ],
  3: [
    { id:'troll',  name:'Stone Troll',  emoji:'🗿', hp:100,atk:18, def:8,  spd:4,  xp:35, gold:[15,25], ai:'regen_slam', regen:10 },
    { id:'dmage',  name:'Dark Mage',    emoji:'🧙', hp:75, atk:20, def:3,  spd:11, xp:38, gold:[18,28], ai:'magic_drain' },
    { id:'wraith', name:'Wraith',       emoji:'👻', hp:65, atk:16, def:2,  spd:15, xp:36, gold:[16,24], ai:'drain', immunities:['poison'], dodge:0.2 },
    { id:'mino',   name:'Minotaur',     emoji:'🐂', hp:110,atk:22, def:7,  spd:6,  xp:40, gold:[20,30], ai:'charge' },
    { id:'harpy',  name:'Harpy',        emoji:'🦅', hp:70, atk:17, def:4,  spd:16, xp:37, gold:[15,25], ai:'screech' },
  ],
  4: [
    { id:'dwhelp',  name:'Dragon Whelp', emoji:'🐉', hp:130,atk:24, def:10, spd:10, xp:55, gold:[25,40], ai:'breathe' },
    { id:'vamp',    name:'Vampire',      emoji:'🧛', hp:115,atk:22, def:8,  spd:12, xp:52, gold:[28,42], ai:'lifesteal', lifesteal:0.3 },
    { id:'demon',   name:'Chaos Demon',  emoji:'😈', hp:125,atk:26, def:7,  spd:9,  xp:58, gold:[30,45], ai:'chaos' },
    { id:'igolem',  name:'Ice Golem',    emoji:'🧊', hp:150,atk:20, def:14, spd:4,  xp:55, gold:[25,38], ai:'chill' },
    { id:'dknight', name:'Dark Knight',  emoji:'⚫', hp:120,atk:25, def:12, spd:8,  xp:56, gold:[27,42], ai:'absorb' },
  ],
  boss: [
    { id:'dglord', name:'Dragon Lord', emoji:'🐲', hp:380,atk:35, def:15, spd:12, xp:200, gold:[100,150], ai:'boss_dragon', isBoss:true },
    { id:'dkng',   name:'Demon King',  emoji:'👿', hp:350,atk:38, def:12, spd:14, xp:200, gold:[100,150], ai:'boss_demon',  isBoss:true },
    { id:'lich',   name:'Lich King',   emoji:'💀', hp:320,atk:32, def:10, spd:15, xp:200, gold:[100,150], ai:'boss_lich',   isBoss:true, immunities:['poison'] },
  ],
};

const ITEMS = [
  { id:'rusty_sword',    name:'Rusty Sword',        emoji:'🗡️', type:'weapon',  rarity:'common',    desc:'+3 ATK',              effect:{atk:3} },
  { id:'steel_sword',    name:'Steel Sword',         emoji:'⚔️', type:'weapon',  rarity:'uncommon',  desc:'+6 ATK',              effect:{atk:6} },
  { id:'war_axe',        name:'War Axe',             emoji:'🪓', type:'weapon',  rarity:'uncommon',  desc:'+9 ATK, -2 SPD',      effect:{atk:9,spd:-2} },
  { id:'enchanted_blade',name:'Enchanted Blade',     emoji:'💫', type:'weapon',  rarity:'rare',      desc:'+8 ATK, +2 SPD',      effect:{atk:8,spd:2} },
  { id:'flaming_sword',  name:'Flaming Sword',       emoji:'🔥', type:'weapon',  rarity:'rare',      desc:'+7 ATK, burns on hit', effect:{atk:7}, special:'burn_hit' },
  { id:'shadow_dagger',  name:'Shadow Dagger',       emoji:'🌑', type:'weapon',  rarity:'rare',      desc:'+5 ATK, +15% crit',   effect:{atk:5,crit:0.15} },
  { id:'holy_sword',     name:'Holy Sword',          emoji:'✝️', type:'weapon',  rarity:'rare',      desc:'+7 ATK, bonus vs undead', effect:{atk:7}, special:'holy' },
  { id:'dragon_slayer',  name:'Dragon Slayer',       emoji:'🐲', type:'weapon',  rarity:'legendary', desc:'+12 ATK, bonus vs bosses', effect:{atk:12}, special:'boss_slayer' },
  { id:'magic_staff',    name:'Arcane Staff',        emoji:'🪄', type:'weapon',  rarity:'uncommon',  desc:'+5 ATK, +20 MP',      effect:{atk:5,maxMp:20} },
  { id:'leather_armor',  name:'Leather Armor',       emoji:'🥋', type:'armor',   rarity:'common',    desc:'+3 DEF',              effect:{def:3} },
  { id:'chain_mail',     name:'Chain Mail',          emoji:'🔗', type:'armor',   rarity:'uncommon',  desc:'+6 DEF, -1 SPD',      effect:{def:6,spd:-1} },
  { id:'plate_armor',    name:'Plate Armor',         emoji:'🛡️', type:'armor',   rarity:'uncommon',  desc:'+10 DEF, -3 SPD',     effect:{def:10,spd:-3} },
  { id:'mage_robe',      name:'Arcane Robe',         emoji:'👘', type:'armor',   rarity:'uncommon',  desc:'+3 DEF, +25 MP',      effect:{def:3,maxMp:25} },
  { id:'shadow_cloak',   name:'Shadow Cloak',        emoji:'🌑', type:'armor',   rarity:'rare',      desc:'+4 DEF, 15% dodge',   effect:{def:4,dodge:0.15} },
  { id:'dragon_scale',   name:'Dragon Scale Armor',  emoji:'🐉', type:'armor',   rarity:'legendary', desc:'+12 DEF, fire resist', effect:{def:12,fireRes:true} },
  { id:'ring_power',     name:'Ring of Power',       emoji:'💍', type:'relic',   rarity:'uncommon',  desc:'+5 ATK',              effect:{atk:5} },
  { id:'ring_prot',      name:'Ring of Protection',  emoji:'💍', type:'relic',   rarity:'uncommon',  desc:'+4 DEF',              effect:{def:4} },
  { id:'amulet_life',    name:'Amulet of Life',      emoji:'📿', type:'relic',   rarity:'uncommon',  desc:'+25 max HP',          effect:{maxHp:25} },
  { id:'boots_speed',    name:'Boots of Speed',      emoji:'👟', type:'relic',   rarity:'uncommon',  desc:'+6 SPD',              effect:{spd:6} },
  { id:'mana_crystal',   name:'Mana Crystal',        emoji:'💎', type:'relic',   rarity:'uncommon',  desc:'+35 max MP',          effect:{maxMp:35} },
  { id:'vampire_fang',   name:'Vampire Fang',        emoji:'🦷', type:'relic',   rarity:'rare',      desc:'Heal 15% of dmg dealt', effect:{}, special:'lifesteal_p' },
  { id:'lucky_clover',   name:'Lucky Clover',        emoji:'🍀', type:'relic',   rarity:'rare',      desc:'+15% crit chance',    effect:{crit:0.15} },
  { id:'thorns_bracelet',name:'Thorns Bracelet',     emoji:'🌵', type:'relic',   rarity:'rare',      desc:'Reflect 25% dmg taken', effect:{}, special:'thorns' },
  { id:'berserk_pendant',name:"Berserker's Pendant", emoji:'🔺', type:'relic',   rarity:'rare',      desc:'+2 ATK per kill (max+20)', effect:{}, special:'kill_stack' },
  { id:'phil_stone',     name:"Philosopher's Stone", emoji:'🟤', type:'relic',   rarity:'legendary', desc:'Regen 5 HP each turn', effect:{}, special:'passive_regen' },
  { id:'hp_sm',  name:'Health Potion',       emoji:'🧪', type:'potion', rarity:'common',    desc:'Restore 35 HP',        effect:{hp:35} },
  { id:'hp_md',  name:'Greater Health Pot',  emoji:'🧪', type:'potion', rarity:'uncommon',  desc:'Restore 70 HP',        effect:{hp:70} },
  { id:'hp_lg',  name:'Mega Health Pot',     emoji:'🧪', type:'potion', rarity:'rare',      desc:'Restore 120 HP',       effect:{hp:120} },
  { id:'mp_pot', name:'Mana Potion',         emoji:'🫧', type:'potion', rarity:'common',    desc:'Restore 30 MP',        effect:{mp:30} },
  { id:'elixir', name:'Full Elixir',         emoji:'⚗️', type:'potion', rarity:'legendary', desc:'Restore ALL HP + MP',  effect:{hp:9999,mp:9999} },
  { id:'str_ton',name:'Strength Tonic',      emoji:'💪', type:'potion', rarity:'uncommon',  desc:'+6 ATK next 5 turns',  effect:{tempAtk:6,tempTurns:5} },
  { id:'def_bew',name:'Defense Brew',        emoji:'🛡️', type:'potion', rarity:'uncommon',  desc:'+6 DEF next 5 turns',  effect:{tempDef:6,tempTurns:5} },
];

const SHOP_CATALOG = [
  {id:'hp_sm',cost:20},{id:'hp_md',cost:40},{id:'mp_pot',cost:20},
  {id:'str_ton',cost:35},{id:'def_bew',cost:35},{id:'leather_armor',cost:50},
  {id:'chain_mail',cost:80},{id:'rusty_sword',cost:40},{id:'steel_sword',cost:70},
  {id:'ring_power',cost:90},{id:'ring_prot',cost:90},{id:'boots_speed',cost:80},
  {id:'lucky_clover',cost:100},{id:'mana_crystal',cost:70},{id:'amulet_life',cost:80},
  {id:'magic_staff',cost:65},{id:'shadow_dagger',cost:110},{id:'shadow_cloak',cost:95},
];

// ============================================================
// GLOBAL STATE
// ============================================================

let G = {};
let lastWasCrit = false;

// ============================================================
// SCREEN MANAGEMENT
// ============================================================

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function toggleHighscores() {
  const el = document.getElementById('title-scores');
  if (el.classList.contains('hidden')) {
    el.classList.remove('hidden');
    renderHighscores();
  } else {
    el.classList.add('hidden');
  }
}

// ============================================================
// GAME INIT
// ============================================================

function selectClass(classId) {
  const cls = CLASSES[classId];
  G = {
    player: {
      classId, name: cls.name, emoji: cls.emoji,
      hp: cls.hp, maxHp: cls.hp,
      mp: cls.mp, maxMp: cls.mp,
      atk: cls.atk, def: cls.def, spd: cls.spd, crit: cls.crit,
      dodge: 0, fireRes: false,
      weapon: null, armor: null, relics: [], inventory: [],
      gold: 0, kills: 0, score: 0,
      lifeSteal: false, thorns: false, passiveRegen: false,
      killStack: false, killStackCount: 0,
    },
    floor: 1, floorPath: [], nodeStep: 0,
    combat: null, pendingNode: null, treasureItem: null,
  };
  G.floorPath = generateFloor(1);
  showScreen('map-screen');
  renderMap();
}

// ============================================================
// MAP
// ============================================================

function generateFloor(n) {
  const templates = {
    1: ['fight','fight', rng()<0.5?'shop':'rest', 'fight','boss'],
    2: ['fight', rng()<0.5?'elite':'fight', 'shop','rest','fight','boss'],
    3: ['fight','elite', rng()<0.5?'shop':'treasure', 'rest','fight','boss'],
    4: ['elite','fight','shop','rest','elite','boss'],
    5: ['fight','elite','treasure','fight','boss'],
  };
  return (templates[n]||templates[5]).map((type,i)=>({type,id:i,done:false}));
}

const NODE_INFO = {
  fight:    {icon:'⚔️',label:'FIGHT'},
  elite:    {icon:'☠️',label:'ELITE'},
  shop:     {icon:'🏪',label:'SHOP'},
  rest:     {icon:'🔥',label:'REST'},
  treasure: {icon:'💎',label:'CHEST'},
  boss:     {icon:'👑',label:'BOSS'},
};

function renderMap() {
  const p = G.player;
  document.getElementById('map-player-info').innerHTML =
    `${p.emoji} ${p.name} | ❤️${p.hp}/${p.maxHp} | ⚡${p.atk} 🛡️${p.def}`;
  document.getElementById('map-floor-label').textContent = `FLOOR ${G.floor}`;
  document.getElementById('map-gold').textContent = `💰 ${p.gold}`;

  const container = document.getElementById('map-container');
  container.innerHTML = '';

  // Render bottom-to-top (index 0 = closest)
  const reversed = [...G.floorPath].reverse();
  reversed.forEach((node, ri) => {
    const actualIdx = G.floorPath.length - 1 - ri;
    const info = NODE_INFO[node.type];

    const row = document.createElement('div');
    row.className = 'map-row';

    const el = document.createElement('div');
    el.className = 'map-node';
    if (node.done) el.classList.add('node-done');
    else if (actualIdx === G.nodeStep) el.classList.add('node-available');
    else if (actualIdx > G.nodeStep) el.classList.add('node-locked');

    el.innerHTML = `<div class="node-icon">${info.icon}</div><div class="node-label">${info.label}</div>`;
    if (actualIdx === G.nodeStep && !node.done) {
      el.onclick = () => visitNode(actualIdx);
    }
    row.appendChild(el);
    container.appendChild(row);

    if (ri < reversed.length - 1) {
      const conn = document.createElement('div');
      conn.className = 'map-connector';
      conn.textContent = '│';
      container.appendChild(conn);
    }
  });
}

function visitNode(idx) {
  G.pendingNode = idx;
  const node = G.floorPath[idx];
  switch(node.type) {
    case 'fight':    startCombat(randomMonster(G.floor, false), false, false); break;
    case 'elite':    startCombat(randomMonster(G.floor, true),  true,  false); break;
    case 'shop':     showShop();     break;
    case 'rest':     showRest();     break;
    case 'treasure': showTreasure(); break;
    case 'boss':     startBoss();    break;
  }
}

function completeNode() {
  if (G.pendingNode !== null) {
    G.floorPath[G.pendingNode].done = true;
    G.nodeStep = G.pendingNode + 1;
    G.pendingNode = null;
  }
}

function randomMonster(floor, isElite) {
  const pool = MONSTERS[Math.min(floor,4)];
  let m = JSON.parse(JSON.stringify(pool[Math.floor(rng()*pool.length)]));
  const scale = 1 + (floor-1)*0.18;
  m.hp  = Math.floor(m.hp  * scale);
  m.atk = Math.floor(m.atk * scale);
  m.def = Math.floor(m.def * scale);
  m.maxHp = m.hp;
  if (isElite) {
    m.hp = m.maxHp = Math.floor(m.hp*1.6);
    m.atk = Math.floor(m.atk*1.3);
    m.xp  = Math.floor(m.xp*1.5);
    m.gold= [Math.floor(m.gold[0]*1.5), Math.floor(m.gold[1]*1.5)];
    m.name = 'Elite ' + m.name;
  }
  return m;
}

function startBoss() {
  const bosses = MONSTERS.boss;
  const b = JSON.parse(JSON.stringify(bosses[Math.floor(rng()*bosses.length)]));
  b.maxHp = b.hp;
  startCombat(b, false, true);
}

// ============================================================
// COMBAT INIT
// ============================================================

function startCombat(monsterData, isElite, isBoss) {
  G.combat = {
    monster: monsterData,
    isElite, isBoss,
    playerEffects: [], monsterEffects: [],
    turnCount: 0, monsterTurnCount: 0,
    phaseTwoTriggered: false, raged: false,
    charged: 0, splitDone: false, deathStrike: false,
    absorbed: 2, locked: false,
  };
  document.getElementById('battle-log').innerHTML =
    '<div class="log-entry log-system">The battle begins!</div>';
  showScreen('combat-screen');
  buildSkillButtons();
  renderCombat();
}

// ============================================================
// COMBAT UI
// ============================================================

function renderCombat() {
  const C = G.combat;
  const p = G.player;
  const m = C.monster;

  document.getElementById('combat-info-left').textContent =
    `FLOOR ${G.floor} · ${C.isBoss?'BOSS':C.isElite?'ELITE':'FIGHT'}`;
  document.getElementById('combat-score-display').textContent = `SCORE: ${p.score}`;

  document.getElementById('monster-name').textContent = m.name;
  document.getElementById('monster-sprite').textContent = m.emoji;
  document.getElementById('monster-hp-text').textContent = `${Math.max(0,m.hp)}/${m.maxHp}`;
  document.getElementById('monster-hp-bar').style.width = `${Math.max(0,m.hp/m.maxHp*100)}%`;
  document.getElementById('monster-stats-display').textContent = `⚡${m.atk}  🛡️${m.def}  💨${m.spd}`;

  document.getElementById('combat-player-name').textContent = p.name;
  document.getElementById('player-sprite').textContent = p.emoji;
  document.getElementById('player-hp-text').textContent = `${Math.max(0,p.hp)}/${p.maxHp}`;
  document.getElementById('player-hp-bar').style.width = `${Math.max(0,p.hp/p.maxHp*100)}%`;
  document.getElementById('player-mp-text').textContent = `${p.mp}/${p.maxMp}`;
  document.getElementById('player-mp-bar').style.width = `${Math.max(0,p.mp/p.maxMp*100)}%`;

  renderEffectBadges('player-status-effects', C.playerEffects);
  renderEffectBadges('monster-status-effects', C.monsterEffects);
  updateSkillButtons();
}

const EFFECT_LABELS = {
  poison:'☠️POI', burn:'🔥BRN', stun:'⚡STN', slow:'🧊SLW',
  atk_up:'💢ATK+', def_up:'🛡️DEF+', spd_up:'💨SPD+',
  dodge:'💨DGE', regen:'💚REG', chill:'❄️CHIL',
};

function renderEffectBadges(elId, effects) {
  document.getElementById(elId).innerHTML = effects.map(e =>
    `<span class="effect-badge effect-${e.type}">${EFFECT_LABELS[e.type]||e.type}×${e.turns}</span>`
  ).join('');
}

function buildSkillButtons() {
  const container = document.getElementById('skill-buttons');
  container.innerHTML = '';
  SKILLS[G.player.classId].forEach((sk, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-skill';
    btn.id = `sk${i}`;
    btn.innerHTML = `${sk.emoji} ${sk.name}<br><span style="font-size:6px;color:#888">${sk.cost}MP</span>`;
    btn.onclick = () => playerAction('skill', i);
    container.appendChild(btn);
  });
}

function updateSkillButtons() {
  SKILLS[G.player.classId].forEach((sk, i) => {
    const btn = document.getElementById(`sk${i}`);
    if (btn) btn.disabled = G.player.mp < sk.cost || (G.combat && G.combat.locked);
  });
}

function setLocked(val) {
  if (!G.combat) return;
  G.combat.locked = val;
  document.querySelectorAll('#combat-actions .btn').forEach(b => b.disabled = val);
  updateSkillButtons();
}

function log(msg, type='system') {
  const el = document.getElementById('battle-log');
  const div = document.createElement('div');
  div.className = `log-entry log-${type}`;
  div.textContent = msg;
  el.prepend(div);
  while (el.children.length > 25) el.removeChild(el.lastChild);
}

function popDamage(amount, type='damage') {
  const pop = document.getElementById('damage-popup');
  pop.className = 'damage-popup';
  if (type === 'heal') pop.classList.add('heal-pop');
  if (type === 'mp')   pop.classList.add('mp-pop');
  pop.textContent = type === 'damage' ? `-${amount}` : `+${amount}${type==='heal'?'❤️':'💧'}`;
  pop.classList.remove('hidden');
  pop.style.animation = 'none';
  void pop.offsetWidth;
  pop.style.animation = '';
  setTimeout(() => pop.classList.add('hidden'), 900);
}

function shake(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 400);
}

function lunge(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('attack-anim');
  void el.offsetWidth;
  el.classList.add('attack-anim');
  setTimeout(() => el.classList.remove('attack-anim'), 350);
}

// ============================================================
// PLAYER ACTIONS
// ============================================================

function playerAction(action, param) {
  if (!G.combat || G.combat.locked) return;

  // Check player stun
  const stunIdx = G.combat.playerEffects.findIndex(e => e.type === 'stun');
  if (stunIdx !== -1) {
    G.combat.playerEffects.splice(stunIdx, 1);
    log('You are stunned and cannot act!', 'effect');
    setLocked(true);
    setTimeout(() => doMonsterTurn(), 500);
    return;
  }

  setLocked(true);
  let msg = '';

  if (action === 'flee') { doFlee(); return; }

  lunge('player-sprite-el');

  if (action === 'attack') {
    msg = doPlayerAttack();
  } else if (action === 'skill') {
    msg = doPlayerSkill(param);
    if (!msg) { setLocked(false); return; }
  }

  if (msg) log(msg, lastWasCrit ? 'crit' : 'player');

  setTimeout(() => {
    renderCombat();
    if (checkMonsterDead()) return;
    if (G.player.passiveRegen) {
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + 5);
      log('Philosopher\'s Stone: +5 HP', 'effect');
    }
    setTimeout(() => doMonsterTurn(), 300);
  }, 350);
}

function doPlayerAttack() {
  const C = G.combat;
  const d = calcDmg(G.player, C.monster, 1, false);
  dealToMonster(d);
  if (G.player.weapon?.special === 'burn_hit') addFx(C.monster,'burn',6,2);
  if (G.player.lifeSteal && d > 0) {
    const h = Math.max(1, Math.floor(d*0.15));
    G.player.hp = Math.min(G.player.maxHp, G.player.hp+h);
    log(`Lifesteal: +${h} HP`, 'effect');
  }
  return `${G.player.name} attacks for ${d} damage!${lastWasCrit?' CRITICAL!':''}`;
}

function doPlayerSkill(idx) {
  const sk = SKILLS[G.player.classId][idx];
  if (!sk || G.player.mp < sk.cost) return '';
  G.player.mp -= sk.cost;
  return sk.use(G);
}

function doFlee() {
  const fleeChance = G.player.spd / (G.player.spd + G.combat.monster.spd);
  if (rng() < fleeChance) {
    log('You fled the battle!', 'system');
    G.player.hp = Math.max(1, G.player.hp - Math.floor(G.player.maxHp*0.08));
    clearCombatEffects();
    completeNode();
    setTimeout(() => { showScreen('map-screen'); renderMap(); }, 500);
  } else {
    log('Failed to flee!', 'system');
    setLocked(false);
    setTimeout(() => doMonsterTurn(), 300);
  }
}

// ============================================================
// MONSTER TURN
// ============================================================

function doMonsterTurn() {
  const C = G.combat;
  const m = C.monster;
  const p = G.player;

  // Tick monster effects
  tickEffects(C.monsterEffects, m, false);
  renderCombat();
  if (checkMonsterDead()) return;

  // Stun check
  const stunIdx = C.monsterEffects.findIndex(e => e.type === 'stun');
  if (stunIdx !== -1) {
    C.monsterEffects.splice(stunIdx, 1);
    log(`${m.name} is stunned and skips its turn!`, 'effect');
    endMonsterTurn();
    return;
  }

  C.monsterTurnCount++;
  lunge('monster-sprite-el');

  setTimeout(() => {
    const aiMsg = runMonsterAI(m, C, p);
    if (aiMsg) log(aiMsg, 'monster');
    renderCombat();
    if (p.hp <= 0) { gameOver(); return; }
    endMonsterTurn();
  }, 250);
}

function endMonsterTurn() {
  const p = G.player;
  tickEffects(G.combat.playerEffects, p, true);
  if (p.hp <= 0) { gameOver(); return; }
  G.combat.turnCount++;
  renderCombat();
  setLocked(false);
}

function runMonsterAI(m, C, p) {
  const pct = m.hp / m.maxHp;
  const t = C.monsterTurnCount;

  // Boss phase 2
  if (m.isBoss && pct <= 0.5 && !C.phaseTwoTriggered) {
    C.phaseTwoTriggered = true;
    const boost = Math.floor(m.atk * 0.4);
    addFxTarget(m, C.monsterEffects, 'atk_up', boost, 999);
    return `💀 ${m.name} ENTERS PHASE 2! Power surges!`;
  }

  switch(m.ai) {
    case 'basic': return monsterBasicAttack(m, p, C);

    case 'split':
      if (pct < 0.3 && !C.splitDone) {
        C.splitDone = true;
        addFxTarget(m, C.monsterEffects, 'atk_up', 4, 999);
        return `${m.name} splits! Enraged!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'steal':
      if (t % 3 === 0 && p.gold > 0) {
        const stolen = Math.min(p.gold, Math.floor(5+rng()*10));
        p.gold -= stolen;
        return `${m.name} steals ${stolen} gold! 💰`;
      }
      return monsterBasicAttack(m, p, C);

    case 'poison_spray':
      if (t % 3 === 0) {
        addFxTarget(p, C.playerEffects, 'poison', 6, 3);
        return `${m.name} sprays poison spores! Poisoned!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'howl':
      if (t % 3 === 0) {
        addFxTarget(m, C.monsterEffects, 'atk_up', 4, 3);
        return `${m.name} howls! ATK increased!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'bone_throw':
      if (t % 2 === 0) {
        const d = Math.max(1, Math.floor(m.atk*0.8));
        applyDmgToPlayer(d, p, C);
        return `${m.name} throws a bone! ${d} damage!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'rage':
      if (pct < 0.25 && !C.raged) {
        C.raged = true;
        addFxTarget(m, C.monsterEffects, 'atk_up', Math.floor(m.atk*0.6), 999);
        return `${m.name} RAGES! ATK greatly increased!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'web_venom':
      if (t % 3 === 0) {
        addFxTarget(p, C.playerEffects, 'slow', 5, 2);
        addFxTarget(p, C.playerEffects, 'poison', 7, 3);
        return `${m.name} injects venom! Poisoned and slowed!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'regen':
    case 'regen_slam':
      if (!C.monsterEffects.find(e=>e.type==='regen')) {
        addFxTarget(m, C.monsterEffects, 'regen', m.regen||5, 999);
      }
      if (m.ai==='regen_slam' && t%3===0) {
        const d = Math.floor(m.atk*1.8);
        applyDmgToPlayer(d, p, C);
        return `${m.name} SLAMS! ${Math.max(1,d-Math.floor(p.def*0.4))} damage!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'magic_drain':
      if (t%2===0) {
        const d = Math.floor(m.atk*1.2);
        p.hp -= d; p.mp = Math.max(0,p.mp-10);
        popDamage(d); shake('player-sprite-el');
        return `${m.name} casts Dark Bolt! ${d} magic dmg! -10 MP!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'drain':
      if (t%2===0) {
        const drain = Math.min(p.mp, 15);
        p.mp -= drain;
        m.hp = Math.min(m.maxHp, m.hp+drain);
        return `${m.name} drains your magic! -${drain} MP!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'charge':
      C.charged = (C.charged||0)+1;
      if (C.charged%3===0) {
        const d = Math.floor(m.atk*2.2);
        applyDmgToPlayer(d, p, C);
        return `${m.name} CHARGES! Massive damage!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'screech':
      if (t%3===0) {
        addFxTarget(p, C.playerEffects, 'stun', 0, 1);
        return `${m.name} screeches! You are stunned next turn!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'breathe':
      if (t%2===0) {
        const d = Math.floor(m.atk*1.3);
        const reduced = p.fireRes ? Math.floor(d*0.5) : d;
        applyDmgToPlayer(reduced, p, C);
        addFxTarget(p, C.playerEffects, 'burn', 8, 2);
        return `${m.name} breathes fire! Burning!${p.fireRes?' (Resisted!)':''}`;
      }
      return monsterBasicAttack(m, p, C);

    case 'lifesteal': {
      const d = monsterRawDmg(m, p, C);
      const heal = Math.floor(d*(m.lifesteal||0.3));
      m.hp = Math.min(m.maxHp, m.hp+heal);
      return `${m.name} strikes and heals ${heal} HP! ${d} damage!`;
    }

    case 'chaos':
      if (t%2===0) {
        const opts = ['poison','burn','stun','slow'];
        const eff = opts[Math.floor(rng()*opts.length)];
        const vals = {poison:8,burn:6,stun:0,slow:4};
        addFxTarget(p, C.playerEffects, eff, vals[eff], 2);
        return `${m.name} channels chaos! ${eff.toUpperCase()} applied!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'chill':
      if (!C.playerEffects.find(e=>e.type==='chill')) {
        addFxTarget(p, C.playerEffects, 'chill', 3, 999);
        log('Chilling aura surrounds you!', 'effect');
      }
      return monsterBasicAttack(m, p, C);

    case 'absorb':
      if (pct<0.5 && !C.deathStrike) {
        C.deathStrike = true;
        const d = Math.floor(m.atk*2);
        applyDmgToPlayer(d, p, C);
        return `${m.name} uses Death Strike!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'boss_dragon':
      if (t%2===0) {
        const d = Math.floor(m.atk*1.4);
        const r = p.fireRes ? Math.floor(d*0.5) : d;
        applyDmgToPlayer(r, p, C);
        addFxTarget(p, C.playerEffects, 'burn', 12, 3);
        return `${m.name} INFERNO BREATH! Burning!${p.fireRes?' (Resisted!)':''}`;
      }
      return monsterBasicAttack(m, p, C);

    case 'boss_demon':
      if (t%3===0) {
        const d1 = monsterRawDmg(m, p, C);
        const d2 = monsterRawDmg(m, p, C);
        return `${m.name} CHAOS BARRAGE! ${d1}+${d2} damage!`;
      } else if (t%2===0) {
        addFxTarget(p, C.playerEffects, 'slow', 4, 2);
        return `${m.name} curses you! Slowed!`;
      }
      return monsterBasicAttack(m, p, C);

    case 'boss_lich':
      if (t%3===0) {
        const drain = Math.min(p.mp, 25);
        p.mp = Math.max(0, p.mp-drain);
        const d = Math.floor(m.atk*1.5);
        p.hp -= d; popDamage(d); shake('player-sprite-el');
        return `${m.name} SOUL DRAIN! ${d} damage! -${drain} MP!`;
      } else if (t%2===0) {
        addFxTarget(p, C.playerEffects, 'poison', 10, 3);
        return `${m.name} casts Death Wail! Poisoned!`;
      }
      return monsterBasicAttack(m, p, C);

    default: return monsterBasicAttack(m, p, C);
  }
}

function monsterBasicAttack(m, p, C) {
  const d = monsterRawDmg(m, p, C);
  return `${m.name} attacks for ${d} damage!`;
}

function monsterRawDmg(m, p, C) {
  // Dodge check
  const dodgeIdx = C.playerEffects.findIndex(e=>e.type==='dodge');
  if (dodgeIdx !== -1 || (p.dodge && rng()<p.dodge)) {
    if (dodgeIdx !== -1) C.playerEffects.splice(dodgeIdx,1);
    log('You dodge the attack!', 'effect');
    return 0;
  }
  return applyDmgToPlayer(m.atk, p, C);
}

function applyDmgToPlayer(rawAtk, p, C) {
  const slowed = C.monsterEffects.find(e=>e.type==='slow');
  const atkMult = slowed ? 0.75 : 1;
  const defBuff = C.playerEffects.filter(e=>e.type==='def_up').reduce((s,e)=>s+e.value,0);
  const totalDef = p.def + defBuff;
  const variance = 0.9 + rng()*0.2;
  const d = Math.max(1, Math.floor((rawAtk*atkMult - totalDef*0.4)*variance));
  p.hp -= d;
  popDamage(d);
  shake('player-sprite-el');
  if (p.thorns && d>0) {
    const reflect = Math.floor(d*0.25);
    dealToMonster(reflect);
    log(`Thorns reflect ${reflect} damage!`, 'effect');
  }
  return d;
}

// ============================================================
// DAMAGE & EFFECTS HELPERS
// ============================================================

function calcDmg(attacker, defender, mult, isMagic, forceCrit=false) {
  const C = G.combat;
  const atkBuff = C.playerEffects.filter(e=>e.type==='atk_up').reduce((s,e)=>s+e.value,0);
  const totalAtk = attacker.atk + atkBuff;
  let base;
  if (isMagic) {
    base = totalAtk * mult;
  } else {
    base = Math.max(1, totalAtk*mult - defender.def*0.4);
  }
  if (attacker.weapon?.special==='holy' && defender.immunities?.includes('poison')) base *= 1.4;
  if (attacker.weapon?.special==='boss_slayer' && C.isBoss) base *= 1.5;
  const isCrit = forceCrit || rng() < attacker.crit;
  lastWasCrit = isCrit;
  return Math.max(1, Math.floor(base*(isCrit?1.5:1)*(0.9+rng()*0.2)));
}

function dealToMonster(d) {
  const m = G.combat.monster;
  if (d <= 0) return;
  // Absorb shield
  if (m.ai==='absorb' && G.combat.absorbed>0) {
    G.combat.absorbed--;
    log(`${m.name}'s shield absorbs the hit!`, 'effect');
    return;
  }
  m.hp -= d;
  popDamage(d);
  shake('monster-sprite-el');
}

function addFx(target, type, value, turns) {
  const C = G.combat;
  const effects = (target===G.player) ? C.playerEffects : C.monsterEffects;
  addFxTarget(target, effects, type, value, turns);
}

function addFxTarget(target, effects, type, value, turns) {
  if (target!==G.player && G.combat.monster?.immunities?.includes(type)) {
    log(`${G.combat.monster.name} is immune to ${type}!`, 'effect');
    return;
  }
  const existing = effects.find(e=>e.type===type);
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    if (value>0) existing.value = Math.max(existing.value, value);
  } else {
    effects.push({type, value, turns});
    if (type==='atk_up') target.atk += value;
    if (type==='def_up') target.def += value;
    if (type==='spd_up') target.spd += value;
  }
}

function tickEffects(effects, target, isPlayer) {
  for (let i=effects.length-1; i>=0; i--) {
    const e = effects[i];
    switch(e.type) {
      case 'poison':
        target.hp -= e.value;
        log(`${isPlayer?G.player.name:G.combat.monster.name} takes ${e.value} poison dmg!`, 'effect');
        break;
      case 'burn':
        target.hp -= e.value;
        log(`${isPlayer?G.player.name:G.combat.monster.name} takes ${e.value} burn dmg!`, 'effect');
        e.value = Math.max(1, e.value-1);
        break;
      case 'regen':
        target.hp = Math.min(target.maxHp, target.hp+e.value);
        log(`${G.combat.monster.name} regenerates ${e.value} HP!`, 'effect');
        break;
    }
    e.turns--;
    if (e.turns<=0) {
      if (e.type==='atk_up') target.atk -= e.value;
      if (e.type==='def_up') target.def -= e.value;
      if (e.type==='spd_up') target.spd -= e.value;
      effects.splice(i,1);
    }
  }
}

function clearCombatEffects() {
  if (!G.combat) return;
  G.combat.playerEffects.forEach(e => {
    if (e.type==='atk_up') G.player.atk -= e.value;
    if (e.type==='def_up') G.player.def -= e.value;
    if (e.type==='spd_up') G.player.spd -= e.value;
  });
  G.combat.playerEffects = [];
}

// ============================================================
// COMBAT END
// ============================================================

function checkMonsterDead() {
  if (G.combat.monster.hp <= 0) {
    G.combat.monster.hp = 0;
    renderCombat();
    combatVictory();
    return true;
  }
  return false;
}

function combatVictory() {
  const C = G.combat;
  const p = G.player;
  const m = C.monster;
  const gold = m.gold[0]+Math.floor(rng()*(m.gold[1]-m.gold[0]));
  p.gold += gold;
  p.score += m.xp + gold;
  p.kills++;
  if (p.killStack && p.killStackCount<10) { p.atk+=2; p.killStackCount++; }
  log(`Victory! +${gold} gold  +${m.xp} pts`, 'system');
  clearCombatEffects();
  completeNode();
  setTimeout(() => {
    if (C.isBoss) {
      if (G.floor>=5) { gameVictory(); return; }
      G.floor++;
      G.floorPath = generateFloor(G.floor);
      G.nodeStep = 0;
    }
    showLoot(C.isBoss);
  }, 600);
}

function gameOver() {
  saveHighscore();
  showScreen('gameover-screen');
  document.getElementById('gameover-stats').innerHTML = buildEndStats();
}

function gameVictory() {
  saveHighscore();
  showScreen('victory-screen');
  document.getElementById('victory-stats').innerHTML = buildEndStats();
}

function buildEndStats() {
  const p = G.player;
  return [
    ['CLASS',         p.name],
    ['FLOOR REACHED', `${G.floor}`],
    ['MONSTERS SLAIN',`${p.kills}`],
    ['GOLD EARNED',   `${p.gold} 💰`],
    ['FINAL SCORE',   `${p.score}`],
    ['HP REMAINING',  `${Math.max(0,p.hp)}/${p.maxHp}`],
  ].map(([label,val])=>
    `<div class="end-stat-row"><span class="end-stat-label">${label}</span><span class="end-stat-value">${val}</span></div>`
  ).join('');
}

// ============================================================
// LOOT
// ============================================================

function showLoot(isBoss) {
  showScreen('loot-screen');
  document.querySelector('#loot-screen .screen-title').textContent =
    isBoss ? '👑 BOSS REWARD' : '🎁 CHOOSE YOUR REWARD';
  const cards = document.getElementById('loot-cards');
  cards.innerHTML = '';
  pickLootItems(3, isBoss).forEach(item => {
    const c = document.createElement('div');
    c.className = `loot-card rarity-${item.rarity}`;
    c.innerHTML = `
      <div class="loot-emoji">${item.emoji}</div>
      <div class="loot-name">${item.name}</div>
      <div class="loot-type">${item.type.toUpperCase()}</div>
      <div class="loot-desc">${item.desc}</div>
      <div class="loot-rarity">${item.rarity.toUpperCase()}</div>
    `;
    c.onclick = () => { equipItem(item); log(`Picked: ${item.name}!`,'item'); showScreen('map-screen'); renderMap(); };
    cards.appendChild(c);
  });
}

function pickLootItems(count, isBoss) {
  const weights = isBoss
    ? {common:5,uncommon:35,rare:40,legendary:20}
    : {common:35,uncommon:40,rare:20,legendary:5};
  const pool = [...ITEMS];
  const result = []; const used = new Set();
  for (let i=0; i<count; i++) {
    let item, tries=0;
    do { item = pool[Math.floor(rng()*pool.length)]; tries++; }
    while ((used.has(item.id)||rng()*100>weights[item.rarity]) && tries<60);
    if (!used.has(item.id)) { used.add(item.id); result.push(item); }
  }
  return result;
}

function skipLoot() { showScreen('map-screen'); renderMap(); }

function equipItem(item) {
  const p = G.player;
  if (item.type==='weapon') {
    if (p.weapon) removeItemEffect(p.weapon);
    applyItemEffect(item); p.weapon = item;
  } else if (item.type==='armor') {
    if (p.armor) removeItemEffect(p.armor);
    applyItemEffect(item); p.armor = item;
  } else if (item.type==='relic') {
    p.relics.push(item); applyItemEffect(item);
    if (item.special==='lifesteal_p')   p.lifeSteal = true;
    if (item.special==='thorns')        p.thorns    = true;
    if (item.special==='passive_regen') p.passiveRegen = true;
    if (item.special==='kill_stack')    p.killStack = true;
  } else if (item.type==='potion') {
    if (p.inventory.length<5) p.inventory.push(item);
    else log('Inventory full! Potion discarded.','system');
  }
}

function applyItemEffect(item) {
  const e=item.effect, p=G.player;
  if (e.atk)   p.atk   += e.atk;
  if (e.def)   p.def   += e.def;
  if (e.spd)   p.spd   += e.spd;
  if (e.crit)  p.crit  += e.crit;
  if (e.dodge) p.dodge += e.dodge;
  if (e.fireRes) p.fireRes = true;
  if (e.maxHp) { p.maxHp+=e.maxHp; p.hp+=e.maxHp; }
  if (e.maxMp) { p.maxMp+=e.maxMp; p.mp+=e.maxMp; }
}

function removeItemEffect(item) {
  const e=item.effect, p=G.player;
  if (e.atk)   p.atk   -= e.atk;
  if (e.def)   p.def   -= e.def;
  if (e.spd)   p.spd   -= e.spd;
  if (e.crit)  p.crit  -= e.crit;
  if (e.dodge) p.dodge -= e.dodge;
  if (e.maxHp) { p.maxHp-=e.maxHp; p.hp=Math.min(p.hp,p.maxHp); }
  if (e.maxMp) { p.maxMp-=e.maxMp; p.mp=Math.min(p.mp,p.maxMp); }
}

// ============================================================
// ITEM MENU (IN COMBAT)
// ============================================================

function toggleItemMenu() {
  const menu = document.getElementById('item-menu');
  menu.classList.toggle('hidden');
  if (!menu.classList.contains('hidden')) renderItemMenu();
}

function renderItemMenu() {
  const list = document.getElementById('item-menu-list');
  list.innerHTML = '';
  if (!G.player.inventory.length) {
    list.innerHTML = '<div style="color:#666;font-size:8px;padding:8px">No items!</div>';
    return;
  }
  G.player.inventory.forEach((item,i) => {
    const btn = document.createElement('div');
    btn.className = 'item-use-btn';
    btn.innerHTML = `<div class="item-emoji">${item.emoji}</div><div>${item.name}</div><div style="color:#88ff88;font-size:6px">${item.desc}</div>`;
    btn.onclick = () => useItemInCombat(i);
    list.appendChild(btn);
  });
}

function useItemInCombat(idx) {
  if (G.combat.locked) return;
  const item = G.player.inventory[idx];
  if (!item) return;
  const e=item.effect, p=G.player;
  if (e.hp) p.hp = Math.min(p.maxHp, p.hp+e.hp);
  if (e.mp) p.mp = Math.min(p.maxMp, p.mp+e.mp);
  if (e.tempAtk) addFx(p,'atk_up',e.tempAtk,e.tempTurns||5);
  if (e.tempDef) addFx(p,'def_up',e.tempDef,e.tempTurns||5);
  log(`Used ${item.name}!`, 'item');
  p.inventory.splice(idx,1);
  document.getElementById('item-menu').classList.add('hidden');
  renderCombat();
  setLocked(true);
  setTimeout(() => doMonsterTurn(), 300);
}

// ============================================================
// SHOP
// ============================================================

function showShop() {
  showScreen('shop-screen');
  document.getElementById('shop-player-gold').textContent = G.player.gold;
  const container = document.getElementById('shop-items');
  container.innerHTML = '';
  [...SHOP_CATALOG].sort(()=>rng()-0.5).slice(0,6).forEach(entry => {
    const item = ITEMS.find(i=>i.id===entry.id);
    if (!item) return;
    const div = document.createElement('div');
    div.className = 'shop-item';
    const canAfford = G.player.gold >= entry.cost;
    div.innerHTML = `
      <div class="shop-item-emoji">${item.emoji}</div>
      <div class="shop-item-name">${item.name}</div>
      <div class="shop-item-desc">${item.desc}</div>
      <div class="shop-item-cost">💰 ${entry.cost}</div>
      <button class="btn btn-buy" onclick="buyShopItem('${item.id}',${entry.cost},this)"
        ${canAfford?'':'disabled'}>BUY</button>
    `;
    container.appendChild(div);
  });
}

function buyShopItem(itemId, cost, btn) {
  const p = G.player;
  if (p.gold<cost) return;
  const item = ITEMS.find(i=>i.id===itemId);
  if (!item) return;
  p.gold -= cost;
  equipItem(item);
  log(`Bought ${item.name} for ${cost} gold!`, 'item');
  document.getElementById('shop-player-gold').textContent = p.gold;
  btn.disabled = true;
  btn.textContent = 'SOLD';
  document.querySelectorAll('.btn-buy:not([disabled])').forEach(b => {
    const c = parseInt(b.closest('.shop-item').querySelector('.shop-item-cost').textContent.replace(/\D/g,''));
    if (p.gold < c) b.disabled = true;
  });
}

function leaveShop() { completeNode(); showScreen('map-screen'); renderMap(); }

// ============================================================
// REST
// ============================================================

function showRest() {
  showScreen('rest-screen');
  document.getElementById('rest-message').textContent = '';
}

function restAction(type) {
  const p = G.player;
  if (type==='heal') {
    const h = Math.floor(p.maxHp*0.35);
    p.hp = Math.min(p.maxHp, p.hp+h);
    document.getElementById('rest-message').textContent = `Rested! Recovered ${h} HP.`;
  } else {
    if (p.weapon) {
      p.weapon.effect.atk = (p.weapon.effect.atk||0)+4;
      p.atk += 4;
      document.getElementById('rest-message').textContent = `${p.weapon.name} upgraded! +4 ATK.`;
    } else if (p.armor) {
      p.armor.effect.def = (p.armor.effect.def||0)+4;
      p.def += 4;
      document.getElementById('rest-message').textContent = `${p.armor.name} upgraded! +4 DEF.`;
    } else {
      p.atk += 3;
      document.getElementById('rest-message').textContent = 'You practice combat! +3 ATK.';
    }
  }
}

function leaveRest() { completeNode(); showScreen('map-screen'); renderMap(); }

// ============================================================
// TREASURE
// ============================================================

function showTreasure() {
  showScreen('treasure-screen');
  const item = pickLootItems(1, false)[0] || ITEMS[0];
  G.treasureItem = item;
  document.getElementById('treasure-content').innerHTML = `
    <div class="treasure-emoji">${item.emoji}</div>
    <div class="treasure-item-name">${item.name}</div>
    <div class="treasure-item-desc">${item.desc}</div>
    <div class="loot-rarity rarity-${item.rarity}">${item.rarity.toUpperCase()}</div>
  `;
}

function leaveTreasure() {
  if (G.treasureItem) { equipItem(G.treasureItem); G.treasureItem = null; }
  completeNode(); showScreen('map-screen'); renderMap();
}

// ============================================================
// HIGHSCORES
// ============================================================

function saveHighscore() {
  const scores = JSON.parse(localStorage.getItem('md_scores')||'[]');
  scores.push({ name:G.player.name, score:G.player.score, floor:G.floor, kills:G.player.kills, date:new Date().toLocaleDateString() });
  scores.sort((a,b)=>b.score-a.score);
  localStorage.setItem('md_scores', JSON.stringify(scores.slice(0,10)));
}

function renderHighscores() {
  const scores = JSON.parse(localStorage.getItem('md_scores')||'[]');
  const el = document.getElementById('title-scores');
  if (!scores.length) {
    el.innerHTML = '<h3>🏆 HIGHSCORES</h3><div class="score-entry"><span>No runs yet!</span></div>';
    return;
  }
  el.innerHTML = '<h3>🏆 HIGHSCORES</h3>' +
    scores.slice(0,5).map((s,i)=>
      `<div class="score-entry">
        <span>#${i+1} ${s.name}</span>
        <span>F${s.floor} · ${s.kills}kills</span>
        <span>${s.score}pts</span>
      </div>`
    ).join('');
}

// ============================================================
// UTILITY
// ============================================================

function rng() { return Math.random(); }
