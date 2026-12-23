'use strict';
// ===== Worldspark gear: weapons, armour, tools, charms, bags, skills and life stories for every single person =====
// An item is one plain number, so thousands of people stay cheap to save:
//   item = kind + 128 * (material + 32 * (quality + 8 * (mod + 16 * relicId)))      0 = nothing  (64 before save version 4)

// ---- materials (what blades, axes and tools are made of) ----
// pow = hitting power of a plain blade, tool = how much faster a tool of it works, dp = German word part
const MATS = [
  {id:'none',   en:'',          dp:'',            pow:0,  tool:1,    col:'#888'},
  {id:'wood',   en:'Wooden',    dp:'Holz',        pow:4.5, tool:.95, col:'#8a6a48'},
  {id:'flint',  en:'Flint',     dp:'Feuerstein',  pow:6,  tool:1,    col:'#8f8a80'},
  {id:'copper', en:'Copper',    dp:'Kupfer',      pow:7.5, tool:1.08, col:'#c8794a'},
  {id:'bronze', en:'Bronze',    dp:'Bronze',      pow:9,  tool:1.12, col:'#d8954a'},
  {id:'iron',   en:'Iron',      dp:'Eisen',       pow:12, tool:1.2,  col:'#8a96a3'},
  {id:'steel',  en:'Steel',     dp:'Stahl',       pow:16, tool:1.28, col:'#c9d3de'},
  {id:'damask', en:'Damask',    dp:'Damast',      pow:19, tool:1.32, col:'#a9b4cf'},
  {id:'alloy',  en:'Alloy',     dp:'Leichtmetall', pow:28, tool:1.45, col:'#b8c2cc'},
  {id:'carbon', en:'Carbon',    dp:'Karbon',      pow:36, tool:1.6,  col:'#3d4248'},
  {id:'plasma', en:'Plasma',    dp:'Plasma',      pow:50, tool:1.8,  col:'#6ff0ff'},
  {id:'titan',  en:'Titanstone', dp:'Titanstein', pow:34, tool:1.5,  col:'#c8733a', boss:1},
  {id:'drake',  en:'Drakebone', dp:'Drachenbein', pow:30, tool:1.5,  col:'#e8d6b8', boss:1},
  {id:'gold',   en:'Gold',      dp:'Gold',        pow:5,  tool:1,    col:'#f2c440'},
  {id:'silver', en:'Silver',    dp:'Silber',      pow:8,  tool:1,    col:'#dfe6ee'},
  {id:'bone',   en:'Bone',      dp:'Knochen',     pow:5,  tool:1,    col:'#efe6cf'},
  {id:'crystal', en:'Crystal',  dp:'Kristall',    pow:10, tool:1.1,  col:'#c8b0ff'},
];
const MAT = Object.fromEntries(MATS.map((m, i) => [m.id, i]));
// the metal each age works with
const ERA_MAT = [MAT.flint, MAT.copper, MAT.bronze, MAT.iron, MAT.steel, MAT.damask, MAT.damask, MAT.damask, MAT.alloy, MAT.alloy, MAT.carbon, MAT.plasma];

// ---- kinds of things. slot: w weapon, t tool, a armour, h helmet, c charm ----
// weapons: mul = times the material's power (blades), pow = fixed power (bows and guns). rng in tiles, cd = time between hits, crit = chance of a big hit
// g = German gender (m/f/n) so adjectives get the right ending
const KINDS = [
  null,
  // melee
  {id:'club',    slot:'w', en:'Club',        de:'keule',       g:'f', mul:1,    rng:.7,  cd:1,    crit:.04, art:'club'},
  {id:'axe',     slot:'w', en:'Axe',         de:'axt',         g:'f', mul:1.08, rng:.75, cd:1.08, crit:.06, art:'waxe'},
  {id:'spear',   slot:'w', en:'Spear',       de:'speer',       g:'m', mul:.95,  rng:1.05, cd:1,   crit:.05, art:'spear'},
  {id:'dagger',  slot:'w', en:'Dagger',      de:'dolch',       g:'m', mul:.8,   rng:.6,  cd:.72,  crit:.16, art:'dagger'},
  {id:'sword',   slot:'w', en:'Sword',       de:'schwert',     g:'n', mul:1.05, rng:.8,  cd:.95,  crit:.09, art:'sword'},
  {id:'mace',    slot:'w', en:'Mace',        de:'streitkolben', g:'m', mul:1.18, rng:.75, cd:1.18, crit:.05, art:'mace'},
  {id:'halberd', slot:'w', en:'Halberd',     de:'hellebarde',  g:'f', mul:1.12, rng:1.2, cd:1.15, crit:.06, art:'halberd'},
  {id:'saber',   slot:'w', en:'Saber',       de:'säbel',       g:'m', mul:1.05, rng:.8,  cd:.85,  crit:.12, art:'saber'},
  {id:'blade',   slot:'w', en:'Blade',       de:'klinge',      g:'f', mul:1.15, rng:.85, cd:.8,   crit:.14, art:'blade'},
  // ranged (fixed power)
  {id:'sling',   slot:'w', en:'Sling',       de:'Schleuder',   g:'f', pow:6,  rng:4,   cd:1.15, crit:.03, shot:'stone',  art:'sling', fixed:1},
  {id:'bow',     slot:'w', en:'Short bow',   de:'Kurzbogen',   g:'m', pow:8.5, rng:5,  cd:1,    crit:.06, shot:'arrow',  art:'bow', fixed:1},
  {id:'longbow', slot:'w', en:'Longbow',     de:'Langbogen',   g:'m', pow:11, rng:6,   cd:1.05, crit:.08, shot:'arrow',  art:'lbow', fixed:1},
  {id:'xbow',    slot:'w', en:'Crossbow',    de:'Armbrust',    g:'f', pow:15, rng:5.5, cd:1.3,  crit:.1,  shot:'bolt',   art:'xbow', fixed:1},
  {id:'arq',     slot:'w', en:'Arquebus',    de:'Arkebuse',    g:'f', pow:19, rng:5,   cd:1.5,  crit:.05, shot:'ball',   art:'musket', fixed:1, gun:1},
  {id:'musket',  slot:'w', en:'Musket',      de:'Muskete',     g:'f', pow:24, rng:5.5, cd:1.4,  crit:.06, shot:'ball',   art:'musket', fixed:1, gun:1},
  {id:'rifle',   slot:'w', en:'Rifle',       de:'Gewehr',      g:'n', pow:32, rng:6.5, cd:1.2,  crit:.1,  shot:'bullet', art:'rifle', fixed:1, gun:1},
  {id:'arifle',  slot:'w', en:'Assault rifle', de:'Sturmgewehr', g:'n', pow:50, rng:7,  cd:.78,  crit:.07, shot:'bullet', art:'arifle', fixed:1, gun:1},
  {id:'brifle',  slot:'w', en:'Battle rifle', de:'Kampfgewehr', g:'n', pow:42, rng:7.5, cd:.9,  crit:.08, shot:'bullet', art:'brifle', fixed:1, gun:1},
  {id:'pulse',   slot:'w', en:'Pulse rifle', de:'Pulsgewehr',  g:'n', pow:56, rng:7.5, cd:.8,   crit:.08, shot:'pulse',  art:'pulse', fixed:1, gun:1},
  {id:'laser',   slot:'w', en:'Laser rifle', de:'Lasergewehr', g:'n', pow:62, rng:8,   cd:.75,  crit:.1,  shot:'laser',  art:'laser', fixed:1, gun:1},
  // tools (they make work go faster; a tool is also better than bare hands in a fight)
  {id:'hatchet', slot:'t', en:'Hatchet',     de:'beil',        g:'n', mul:.45, rng:.7, cd:1.1, crit:.03, art:'axe', job:'woodcutter', era:0},
  {id:'pick',    slot:'t', en:'Pick',        de:'spitzhacke',  g:'f', mul:.4,  rng:.7, cd:1.2, crit:.03, art:'pick', job:'miner', era:1},
  {id:'hoe',     slot:'t', en:'Hoe',         de:'hacke',       g:'f', mul:.3,  rng:.8, cd:1.1, crit:.02, art:'hoe', job:'farmer', era:1},
  {id:'hammer',  slot:'t', en:'Hammer',      de:'hammer',      g:'m', mul:.45, rng:.7, cd:1.1, crit:.03, art:'hammer', job:'builder', era:0},
  {id:'tongs',   slot:'t', en:'Smith hammer', de:'schmiedehammer', g:'m', mul:.5, rng:.7, cd:1.1, crit:.04, art:'hammer', job:'smith', era:0},
  {id:'rod',     slot:'t', en:'Fishing rod', de:'Angel',       g:'f', pow:1.5, rng:.7, cd:1, crit:0, art:'rod', job:'fisher', era:2, fixed:1},
  {id:'basket',  slot:'t', en:'Basket',      de:'Korb',        g:'m', pow:1,  rng:.7, cd:1, crit:0, art:'basket', job:'gatherer', era:0, fixed:1},
  {id:'staff',   slot:'t', en:'Prayer staff', de:'Gebetsstab', g:'m', pow:3,  rng:.8, cd:1, crit:.02, art:'staff', job:'priest', era:2, fixed:1},
  {id:'book',    slot:'t', en:'Book',        de:'Buch',        g:'n', pow:1,  rng:.7, cd:1, crit:0, art:'book', job:'scholar', era:4, fixed:1},
  {id:'purse',   slot:'t', en:'Trade bag',   de:'Handelsbeutel', g:'m', pow:1, rng:.7, cd:1, crit:0, art:'bag', job:'trader', era:3, need:'market', fixed:1},
  {id:'banner',  slot:'t', en:'Banner',      de:'Banner',      g:'n', pow:2,  rng:.8, cd:1, crit:0, art:'flag', job:'settler', era:2, fixed:1},
  // body armour (arm = armour points)
  {id:'hide',    slot:'a', en:'Hide cloak',  de:'Fellumhang',  g:'m', arm:1,   era:0, art:'hide'},
  {id:'leather', slot:'a', en:'Leather jerkin', de:'Lederwams', g:'n', arm:1.6, era:1, art:'leather'},
  {id:'scale',   slot:'a', en:'Scale armour', de:'Schuppenpanzer', g:'m', arm:2.4, era:2, art:'scale'},
  {id:'mail',    slot:'a', en:'Chain mail',  de:'Kettenhemd',  g:'n', arm:3.4, era:3, art:'mail'},
  {id:'plate',   slot:'a', en:'Plate armour', de:'Plattenpanzer', g:'m', arm:5.4, era:4, art:'plate'},
  {id:'cuirass', slot:'a', en:'Cuirass',     de:'Kürass',      g:'m', arm:6,   era:5, art:'cuirass'},
  {id:'coat',    slot:'a', en:'Buff coat',   de:'Lederkoller', g:'m', arm:5.6, era:6, art:'coat'},
  {id:'uniform', slot:'a', en:'Field uniform', de:'Felduniform', g:'f', arm:7, era:7, art:'uniform'},
  {id:'vest',    slot:'a', en:'Flak vest',   de:'Splitterweste', g:'f', arm:10, era:8, art:'vest'},
  {id:'combat',  slot:'a', en:'Combat suit', de:'Kampfanzug',  g:'m', arm:11.5, era:9, art:'vest'},
  {id:'nano',    slot:'a', en:'Nano weave',  de:'Nanogewebe',  g:'n', arm:13, era:10, art:'nano'},
  {id:'starsuit', slot:'a', en:'Star suit',  de:'Sternenanzug', g:'m', arm:15.5, era:11, art:'star'},
  // helmets
  {id:'bonehelm', slot:'h', en:'Bone helm',  de:'Knochenhelm', g:'m', arm:.5, era:0, art:0},
  {id:'cap',     slot:'h', en:'Copper cap',  de:'Kupferhaube', g:'f', arm:.8, era:1, art:1},
  {id:'bhelm',   slot:'h', en:'Bronze helm', de:'Bronzehelm',  g:'m', arm:1.1, era:2, art:2},
  {id:'ihelm',   slot:'h', en:'Iron helm',   de:'Eisenhelm',   g:'m', arm:1.6, era:3, art:3},
  {id:'greathelm', slot:'h', en:'Great helm', de:'Topfhelm',   g:'m', arm:2.4, era:4, art:4},
  {id:'morion',  slot:'h', en:'Morion',      de:'Morion',      g:'m', arm:2.6, era:5, art:5},
  {id:'tricorn', slot:'h', en:'Tricorn hat', de:'Dreispitz',   g:'m', arm:1.2, era:6, art:6},
  {id:'shako',   slot:'h', en:'Shako',       de:'Tschako',     g:'m', arm:1.6, era:7, art:7},
  {id:'shelmet', slot:'h', en:'Steel helmet', de:'Stahlhelm',  g:'m', arm:3.6, era:8, art:8},
  {id:'chelmet', slot:'h', en:'Combat helmet', de:'Gefechtshelm', g:'m', arm:4.2, era:9, art:9},
  {id:'visor',   slot:'h', en:'Visor helmet', de:'Visierhelm', g:'m', arm:5,   era:10, art:10},
  {id:'starhelm', slot:'h', en:'Star helmet', de:'Sternenhelm', g:'m', arm:6,  era:11, art:11},
  // charms
  {id:'fangs',   slot:'c', en:'Fang necklace', de:'Zahnkette', g:'f', art:'fangs'},
  {id:'amulet',  slot:'c', en:'Amulet',      de:'Amulett',     g:'n', art:'amulet'},
  {id:'ring',    slot:'c', en:'Ring',        de:'Ring',        g:'m', art:'ring'},
  {id:'icon',    slot:'c', en:'Holy symbol', de:'Glaubenszeichen', g:'n', art:'icon'},
  {id:'stone',   slot:'c', en:'Lucky stone', de:'Glücksstein', g:'m', art:'stone'},
  {id:'medal',   slot:'c', en:'Medal',       de:'Orden',       g:'m', art:'medal'},
  // tools that fit the age (era = first age it shows up; need = a discovery it needs). Real history:
  // bone harpoons (Stone Age), woven nets (Copper Age), rod and line (Egypt, Bronze Age), reels (1700s),
  // clay tablets (Mesopotamia), papyrus scrolls, books (codex), laptops; coins only once money exists
  {id:'harpoon', slot:'t', en:'Bone harpoon', de:'Knochenharpune', g:'f', pow:3, rng:.9, cd:1, crit:.03, art:'harpoon', job:'fisher', era:0, fixed:1},
  {id:'net',     slot:'t', en:'Fishing net', de:'Fischernetz',  g:'n', pow:1, rng:.7, cd:1, crit:0, art:'net', job:'fisher', era:1, fixed:1},
  {id:'reel',    slot:'t', en:'Rod and reel', de:'Rollenangel', g:'f', pow:1.5, rng:.7, cd:1, crit:0, art:'reel', job:'fisher', era:7, fixed:1},
  {id:'drum',    slot:'t', en:'Spirit drum', de:'Geistertrommel', g:'f', pow:1.5, rng:.7, cd:1, crit:0, art:'drum', job:'priest', era:0, fixed:1},
  {id:'hbook',   slot:'t', en:'Holy book',   de:'Heiliges Buch', g:'n', pow:1, rng:.7, cd:1, crit:0, art:'hbook', job:'priest', era:6, fixed:1},
  {id:'tablet',  slot:'t', en:'Clay tablet', de:'Tontafel',    g:'f', pow:1, rng:.7, cd:1, crit:0, art:'tablet', job:'scholar', era:0, fixed:1},
  {id:'scroll',  slot:'t', en:'Scroll',      de:'Schriftrolle', g:'f', pow:1, rng:.7, cd:1, crit:0, art:'scroll', job:'scholar', era:3, fixed:1},
  {id:'laptop',  slot:'t', en:'Laptop',      de:'Laptop',      g:'m', pow:1, rng:.7, cd:1, crit:0, art:'laptop', job:'scholar', era:10, fixed:1},
  {id:'holopad', slot:'t', en:'Holo pad',    de:'Holotafel',   g:'f', pow:1, rng:.7, cd:1, crit:0, art:'holopad', job:'scholar', era:11, fixed:1},
  {id:'sack',    slot:'t', en:'Trade sack',  de:'Handelssack', g:'m', pow:1, rng:.7, cd:1, crit:0, art:'sack', job:'trader', era:0, fixed:1},
  {id:'torch',   slot:'t', en:'Torch',       de:'Fackel',      g:'f', pow:2, rng:.8, cd:1, crit:0, art:'torch', job:'settler', era:0, fixed:1},
  {id:'dstick',  slot:'t', en:'Digging stick', de:'Grabstock', g:'m', pow:1.5, rng:.8, cd:1.1, crit:0, art:'dstick', job:'farmer', era:0, fixed:1},
  {id:'antler',  slot:'t', en:'Antler pick', de:'Geweihhacke', g:'f', pow:2.5, rng:.7, cd:1.2, crit:.02, art:'antler', job:'miner', era:0, fixed:1},
  {id:'jhammer', slot:'t', en:'Jackhammer',  de:'Presslufthammer', g:'m', pow:4, rng:.7, cd:1.2, crit:.02, art:'jhammer', job:'miner', era:8, fixed:1, tool:1.6},
  {id:'csaw',    slot:'t', en:'Chainsaw',    de:'Kettensäge',  g:'f', pow:5, rng:.7, cd:1.1, crit:.03, art:'csaw', job:'woodcutter', era:8, fixed:1, tool:1.7},
];
const KIND = {}; KINDS.forEach((k, i) => { if (k) KIND[k.id] = i });
// every job's tools, oldest first; toolFor() picks the newest one the realm has reached
const TOOLS_OF = {}; KINDS.forEach((k, i) => { if (k && k.job) (TOOLS_OF[k.job] = TOOLS_OF[k.job] || []).push(i) });
for (const j in TOOLS_OF) TOOLS_OF[j].sort((a, b) => KINDS[a].era - KINDS[b].era);
const toolFor = (job, k) => { const L = TOOLS_OF[job]; if (!L) return 0; const era = k ? k.era : 0, F = k ? k.flags : {}; let best = 0; for (const i of L) if (KINDS[i].era <= era && (!KINDS[i].need || F[KINDS[i].need])) best = i; return best || L[0] };

// ---- quality and special powers ----
const QUAL = [
  {id:'crude', en:'Crude',      de:'grob',        mul:.8,  col:'#a39a88'},
  {id:'common', en:'',          de:'',            mul:1,   col:'#ece3cf'},
  {id:'fine',  en:'Fine',       de:'fein',        mul:1.15, col:'#8fd26a'},
  {id:'master', en:'Masterwork', de:'meisterhaft', mul:1.32, col:'#5fb4f0'},
  {id:'legend', en:'Legendary', de:'legendär',    mul:1.6, col:'#f2b33d'},
];
const MODS = [
  {id:'',       en:'',         de:''},
  {id:'keen',   en:'Keen',     de:'scharf',      txt:'+12% big hits', deT:'+12% Volltreffer', crit:.12},
  {id:'heavy',  en:'Heavy',    de:'wuchtig',     txt:'+15% damage, slower', deT:'+15% Schaden, langsamer', dmg:1.15, cd:1.15},
  {id:'swift',  en:'Swift',    de:'flink',       txt:'hits 15% faster', deT:'schlägt 15% schneller', cd:.85},
  {id:'flaming', en:'Flaming', de:'flammend',    txt:'+12% damage, +40% vs beasts', deT:'+12% Schaden, +40% gegen Bestien', dmg:1.12},
  {id:'thirsty', en:'Thirsty', de:'durstig',     txt:'drinks 20% of the damage as health', deT:'trinkt 20% des Schadens als Leben'},
  {id:'holy',   en:'Holy',     de:'heilig',      txt:'+40% vs monsters, madmen and outlaws', deT:'+40% gegen Monster, Wahnsinnige und Banditen'},
  {id:'cursed', en:'Cursed',   de:'verflucht',   txt:'-15% damage', deT:'-15% Schaden', dmg:.85},
  {id:'sturdy', en:'Sturdy',   de:'fest',        txt:'+30% armour', deT:'+30% Rüstung', arm:1.3},
  {id:'lucky',  en:'Lucky',    de:'glückbringend', txt:'dodges 8% more hits', deT:'weicht 8% mehr Treffern aus', dodge:.08},
  {id:'vigor',  en:'Mending',  de:'heilend',     txt:'slowly heals wounds', deT:'heilt Wunden langsam'},
  {id:'wit',    en:'Wise',     de:'weise',       txt:'+25% smarts', deT:'+25% Köpfchen', int:1.25},
  {id:'haste',  en:'Winged',   de:'beflügelnd',  txt:'+10% speed', deT:'+10% Tempo', spd:1.1},
];
const MOD = Object.fromEntries(MODS.map((m, i) => [m.id, i]));
const WEAPON_MODS = ['keen', 'heavy', 'swift', 'flaming', 'thirsty', 'holy', 'cursed'], ARMOR_MODS = ['sturdy', 'lucky', 'vigor'], CHARM_MODS = ['lucky', 'vigor', 'wit', 'haste', 'keen', 'sturdy'];

// ---- what each age hands its soldiers ----
// (real history: stone clubs, spears and axes; copper axes and daggers; the first swords around 1700 BC;
// longbows and crossbows in the Middle Ages; muskets, then rifles; assault rifles only after 1944)
const ERA_KIT = [
  {melee:['club', 'spear', 'axe'], ranged:null},
  {melee:['axe', 'spear', 'dagger'], ranged:'sling'},
  {melee:['sword', 'spear', 'axe'], ranged:'bow'},
  {melee:['spear', 'sword', 'axe'], ranged:'bow'},
  {melee:['sword', 'mace', 'halberd'], ranged:['longbow', 'xbow']},
  {melee:['sword', 'halberd', 'saber'], ranged:'xbow'},
  {melee:['saber'], ranged:'musket', guns:1},
  {melee:['saber'], ranged:'rifle', guns:1},
  {melee:['saber'], ranged:'rifle', guns:1},
  {melee:['dagger'], ranged:'brifle', guns:1},
  {melee:['dagger'], ranged:'arifle', guns:1},
  {melee:['blade'], ranged:'laser', guns:1},
];
const BODY_OF = KINDS.map((k, i) => k && k.slot === 'a' ? i : 0).filter(Boolean), HELM_OF = KINDS.map((k, i) => k && k.slot === 'h' ? i : 0).filter(Boolean);

// ---- things people carry in their bag ----
const GOODS = [
  null,
  {id:'ration', en:'Ration',   de:'Proviant',    val:1, col:'#d8a54a'},
  {id:'herbs',  en:'Herbs',    de:'Kräuter',     val:2, col:'#6fbf5a'},
  {id:'pelt',   en:'Pelt',     de:'Fell',        val:4, col:'#b08458'},
  {id:'fang',   en:'Fang',     de:'Zahn',        val:5, col:'#efe6cf'},
  {id:'fish',   en:'Fish',     de:'Fisch',       val:2, col:'#7fb6d6'},
  {id:'gem',    en:'Gem',      de:'Edelstein',   val:12, col:'#d65a9a'},
  {id:'scroll', en:'Scroll',   de:'Schriftrolle', val:3, col:'#efe0b8'},
  {id:'candle', en:'Candle',   de:'Kerze',       val:2, col:'#f2e0a0'},
  {id:'ore',    en:'Ore',      de:'Erz',         val:3, col:'#8a7a6a'},
  {id:'spice',  en:'Spice',    de:'Gewürz',      val:6, col:'#d0603a'},
  {id:'shell',  en:'Shell',    de:'Muschel',     val:2, col:'#f0c8b0'},
  {id:'seeds',  en:'Seeds',    de:'Saatgut',     val:1, col:'#c8b070'},
  {id:'scale',  en:'Drake scale', de:'Drachenschuppe', val:40, col:'#c8452e'},
  {id:'shard',  en:'Titan shard', de:'Titansplitter', val:40, col:'#e8803a'},
];
const GOOD = {}; GOODS.forEach((g, i) => { if (g) GOOD[g.id] = i });

// ---- skills: war, diplomacy, stewardship, craft (1..20) ----
const SKILLS = [
  {id:'war', en:'Warfare', de:'Kampfkunst', col:'#e2453c'},
  {id:'dip', en:'Diplomacy', de:'Diplomatie', col:'#3fc1c9'},
  {id:'stew', en:'Stewardship', de:'Verwaltung', col:'#f2b230'},
  {id:'craft', en:'Craft', de:'Handwerk', col:'#c8875a'},
];
const RACE_SKILL = {hearth:[0, 2, 2, 1], moss:[-2, 3, 3, 1], ember:[3, -2, 0, 3], tide:[0, 3, 2, 0], stone:[1, -1, 1, 4], sky:[0, 1, 1, 1], glim:[-2, 2, 1, 2], tusk:[4, -3, -1, 0]};
const LEGEND_NAMES = {
  en: ['Root-Cleaver', 'Kingsorrow', 'Hailbringer', 'Grey Promise', 'the Long Answer', 'Tidebiter', 'Moonsplitter', 'the Patient', 'Ash-Whisper', 'Last Word', 'the Quiet End', 'Stormcaller', 'Dawnedge', 'Bonebreaker', 'Starsplinter', 'the Ninth Ember', 'Oak-Heart', 'the Hungry', 'Frostlight', 'Mercy'],
  de: ['Wurzelspalter', 'Königsgram', 'Hagelbringer', 'Graues Versprechen', 'Lange Antwort', 'Gezeitenbeißer', 'Mondspalter', 'Der Geduldige', 'Aschenflüstern', 'Letztes Wort', 'Stilles Ende', 'Sturmrufer', 'Morgenschneide', 'Knochenbrecher', 'Sternsplitter', 'Neunte Glut', 'Eichenherz', 'Der Hungrige', 'Frostlicht', 'Gnade'],
};

const Gear = {
  // ---------------- item numbers ----------------
  make(kind, mat, q, mod, lid) { return kind + 128 * ((mat || 0) + 32 * ((q || 0) + 8 * ((mod || 0) + 16 * (lid || 0)))) },
  kind(it) { return it % 128 }, mat(it) { return Math.floor(it / 128) % 32 }, q(it) { return Math.floor(it / 4096) % 8 },
  mod(it) { return Math.floor(it / 32768) % 16 }, lid(it) { return Math.floor(it / 524288) },
  K(it) { return KINDS[it % 128] || null },
  // saves before version 4 packed items with 64 kinds
  recode(it) { return typeof it === 'number' && it > 0 ? this.make(it % 64, Math.floor(it / 64) % 32, Math.floor(it / 2048) % 8, Math.floor(it / 16384) % 16, Math.floor(it / 262144)) : it },
  // ---------------- numbers that matter in a fight ----------------
  pow(it) { // hitting power of a weapon or tool
    if (!it) return 0;
    const K = this.K(it); if (!K) return 0;
    const M = MODS[this.mod(it)];
    return (K.fixed ? K.pow : MATS[this.mat(it)].pow * K.mul) * QUAL[this.q(it)].mul * (M.dmg || 1);
  },
  arm(it) { if (!it) return 0; const K = this.K(it); return K && K.arm ? K.arm * QUAL[this.q(it)].mul * (MODS[this.mod(it)].arm || 1) : 0 },
  value(it) { // worth in gold
    if (!it) return 0; const K = this.K(it); if (!K) return 0;
    const base = K.slot === 'w' ? this.pow(it) * 1.4 : K.slot === 'a' || K.slot === 'h' ? this.arm(it) * 4 : K.slot === 'c' ? 10 : this.pow(it) + 2;
    return Math.round(base * [0.6, 1, 1.6, 2.6, 8][this.q(it)] + (this.mod(it) ? 4 : 0));
  },
  score(it) { if (!it) return -1; const K = this.K(it); return !K ? -1 : K.slot === 'w' ? this.pow(it) + (K.fixed ? 0 : .5) : K.slot === 'a' || K.slot === 'h' ? this.arm(it) : this.q(it) * 2 + (this.mod(it) ? 3 : 0) },
  // ---------------- names (English or German) ----------------
  adjDE(stem, g) { return stem ? stem + (g === 'm' ? 'er' : g === 'f' ? 'e' : 'es') : '' },
  name(it, art) {
    if (!it) return '';
    const K = this.K(it); if (!K) return '?';
    const lid = this.lid(it), R = lid && Sim.relic(lid);
    if (R) return R.n;
    return this.plain(it, art);
  },
  plain(it, art) { // "Fine Keen Bronze Sword" / "Feines scharfes Bronzeschwert"
    if (!it || !this.K(it)) return '';
    const K = this.K(it), m = this.mat(it), q = this.q(it), md = this.mod(it), M = MATS[m];
    if (GER) {
      const noun = K.fixed || !m || K.slot === 'a' || K.slot === 'h' || K.slot === 'c' ? K.de : M.dp + K.de;
      const adj = [QUAL[q].de, MODS[md].de].filter(Boolean).map(a => this.adjDE(a, K.g));
      let s = adj.concat(noun.charAt(0).toUpperCase() + noun.slice(1)).join(' ');
      if (art) s = (K.g === 'f' ? 'eine ' : 'ein ') + (adj.length ? s.replace(/^(\S+?)(er|es)\b/, (x, a, e) => a + (K.g === 'm' ? 'er' : K.g === 'n' ? 'es' : e)) : s);
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
    const words = [QUAL[q].en, MODS[md].en, K.fixed || !m || K.slot !== 'w' && K.slot !== 't' ? '' : M.en, K.en].filter(Boolean);
    let s = words.join(' ');
    if (art) s = (/^[AEIOU]/.test(s) ? 'an ' : 'a ') + s;
    return s;
  },
  tip(it) { // one line on what it does
    if (!it) return '';
    const K = this.K(it), md = MODS[this.mod(it)], bits = [];
    if (K.slot === 'w' || K.slot === 't') bits.push(tr('power ', 'Kraft ') + this.pow(it).toFixed(1));
    if (K.slot === 'w') bits.push(tr('reach ', 'Reichweite ') + K.rng);
    if (K.slot === 'a' || K.slot === 'h') bits.push(tr('armour ', 'Rüstung ') + this.arm(it).toFixed(1));
    if (K.slot === 't' && !K.fixed) bits.push(tr('works ', 'arbeitet ') + Math.round((MATS[this.mat(it)].tool * QUAL[this.q(it)].mul - 1) * 100 + 0) + '%' + tr(' faster', ' schneller'));
    if (md.id) bits.push(GER ? md.deT : md.txt);
    return bits.join(' · ');
  },
  // ---------------- what a person has on them ----------------
  modOf(u, key) { // e.g. total dodge from every item worn
    let v = 0;
    for (const it of [u.wp, u.ar, u.hm, u.ch]) if (it) { const m = MODS[this.mod(it)]; if (m[key]) v += m[key] }
    return v;
  },
  hasMod(u, id) { const m = MOD[id]; for (const it of [u.wp, u.ar, u.hm, u.ch]) if (it && this.mod(it) === m) return true; return false },
  hand(u) { return u.wp || u.tl || 0 }, // what they fight with
  armour(u) { return this.arm(u.ar) + this.arm(u.hm) },
  toolMul(u) { const t = u.tl; if (!t) return 1; const K = this.K(t); return K && !K.fixed ? MATS[this.mat(t)].tool * (.9 + QUAL[this.q(t)].mul * .1) : K ? K.tool || 1 : 1 },
  // ---------------- bags ----------------
  bagAdd(u, g, n = 1) {
    if (!u.bag) u.bag = [];
    for (let i = 0; i < u.bag.length; i += 2) if (u.bag[i] === g) { u.bag[i + 1] = Math.min(9, u.bag[i + 1] + n); return true }
    if (u.bag.length >= 8) { // full: drop the cheapest thing
      let lo = -1, lv = 1e9; for (let i = 0; i < u.bag.length; i += 2) { const v = GOODS[u.bag[i]].val; if (v < lv) { lv = v; lo = i } }
      if (lv >= GOODS[g].val) return false;
      u.bag.splice(lo, 2);
    }
    u.bag.push(g, Math.min(9, n)); return true;
  },
  bagHas(u, g) { if (!u.bag) return 0; for (let i = 0; i < u.bag.length; i += 2) if (u.bag[i] === g) return u.bag[i + 1]; return 0 },
  bagTake(u, g, n = 1) {
    if (!u.bag) return false;
    for (let i = 0; i < u.bag.length; i += 2) if (u.bag[i] === g) { if (u.bag[i + 1] < n) return false; u.bag[i + 1] -= n; if (!u.bag[i + 1]) u.bag.splice(i, 2); return true }
    return false;
  },
};

// ================= the simulation side =================
Object.assign(Sim, {
  relic(lid) { return this.S.relics && this.S.relics.find(r => r.id === lid) },
  // ---------------- skills and life stories ----------------
  rollSkills(u, parents) {
    const rng = this.rng, R = RACES[u.r], b = RACE_SKILL[R.id] || [0, 0, 0, 0];
    const sk = [0, 1, 2, 3].map(i => {
      let v = 4 + rng.int(0, 6) + b[i];
      if (parents && parents.length) v = Math.round((v + parents.reduce((m, p) => m + (p.sk ? p.sk[i] : 6), 0) / parents.length) / 2 + rng.int(-1, 1));
      return v;
    });
    const T = u.tr;
    if (T.includes('strong') || T.includes('brave') || T.includes('bloodthirsty')) sk[0] += 2;
    if (T.includes('coward') || T.includes('peaceful')) sk[0] -= 2;
    if (T.includes('charming') || T.includes('kind')) sk[1] += 3;
    if (T.includes('cruel')) sk[1] -= 2;
    if (T.includes('wise') || T.includes('greedy')) sk[2] += 2;
    if (T.includes('genius')) { sk[3] += 3; sk[2] += 1 }
    if (T.includes('dim')) sk[3] -= 2;
    u.sk = sk.map(v => clamp(v, 1, 20));
  },
  skill(u, i) { return u.sk ? u.sk[i] : 6 },
  train(u, i, p) { if (u.r >= 0 && u.sk && u.sk[i] < 20 && this.rng.f() < p) u.sk[i]++ },
  // short life-story lines: [year, kind, text-ish]
  bio(u, kind, a) {
    if (u.r < 0 || this.headless && !this.keepBio) { if (u.r < 0) return }
    if (!u.bio) u.bio = [];
    u.bio.push([this.S.year, kind, a == null ? '' : a]);
    if (u.bio.length > 9) u.bio.splice(1, 1); // keep the birth line, drop the oldest after it
  },
  // ---------------- giving people their things ----------------
  eraMat(k) { return ERA_MAT[k ? k.era : 0] },
  // charms people could really have made then: teeth and stones first, gold and silver from the Copper Age, rings from the Bronze Age
  eraCharm(k, q, mod) {
    const era = k ? k.era : 0, rng = this.rng;
    if (era < 1) return Gear.make(KIND[rng.pick(['fangs', 'stone'])], MAT.bone, q, mod);
    return Gear.make(KIND[rng.pick(era < 2 ? ['amulet', 'stone'] : ['ring', 'amulet', 'stone'])], rng.pick(era < 2 ? [MAT.gold, MAT.bone] : [MAT.silver, MAT.gold, MAT.crystal]), q, mod);
  },
  rollQ(base, skill) { // quality from a maker's skill: crude .. masterwork (legendary is separate)
    const r = this.rng.f() * 100 + (skill - 8) * 3.2 + base;
    return r < 14 ? 0 : r < 78 ? 1 : r < 96 ? 2 : 3;
  },
  rollMod(list, p) { return this.rng.f() < p ? MOD[this.rng.pick(list)] : 0 },
  // a weapon of this age: melee or ranged
  eraWeapon(k, ranged, q, mod) {
    const era = k ? k.era : 0, kit = ERA_KIT[era], F = k ? k.flags : {};
    let id;
    if (ranged && kit.ranged) {
      id = Array.isArray(kit.ranged) ? this.rng.pick(kit.ranged) : kit.ranged;
      if (id === 'bow' && !F.archers) id = 'sling';
      if ((id === 'longbow' || id === 'xbow') && !F.archers) id = 'sling';
      if (kit.guns && !F.guns) id = 'xbow';
      if (id === 'laser' && !F.laser) id = 'pulse';
      if (id === 'musket' && !F.guns && era >= E.powder) id = 'xbow';
    } else id = this.rng.pick(kit.melee);
    const Kd = KINDS[KIND[id]];
    let m = Kd.fixed ? 0 : ERA_MAT[era];
    if (id === 'club' && this.rng.f() < .5) m = MAT.wood;
    return Gear.make(KIND[id], m, q, mod);
  },
  eraBody(k, q, mod) { const era = k ? k.era : 0; let best = BODY_OF[0]; for (const i of BODY_OF) if (KINDS[i].era <= era) best = i; return Gear.make(best, 0, q, mod) },
  eraHelm(k, q, mod) { const era = k ? k.era : 0; if (era < 1) return 0; /* no helmets in the Stone Age */ let best = HELM_OF[0]; for (const i of HELM_OF) if (KINDS[i].era <= era) best = i; return Gear.make(best, 0, q, mod) },
  wantsRanged(u, k) { const era = k ? k.era : 0; return !!(ERA_KIT[era].ranged && (ERA_KIT[era].guns && (!k || k.flags.guns) || u.id % 3 === 0)) },
  // soldiers get a kit: from the town's armoury if it has something, otherwise a plain one the village makes
  kitOut(u, quiet) {
    const s = u.s && this.ST(u.s), k = u.k && this.K(u.k);
    const ranged = this.wantsRanged(u, k);
    const takeBest = (slot, ok) => {
      if (!s || !s.arm || !s.arm.length) return 0;
      let bi = -1, bv = -1;
      for (let i = 0; i < s.arm.length; i++) { const it = s.arm[i], K = Gear.K(it); if (!K || K.slot !== slot || ok && !ok(K)) continue; const v = Gear.score(it); if (v > bv) { bv = v; bi = i } }
      if (bi < 0) return 0;
      return s.arm.splice(bi, 1)[0];
    };
    const wantR = K => !!K.shot === ranged;
    if (!u.wp || Gear.K(u.wp).slot !== 'w') { u.wp = takeBest('w', wantR) || this.eraWeapon(k, ranged, this.rng.f() < .55 ? 0 : 1, 0); if (!quiet) this.bio(u, 'arm', u.wp) }
    if (!u.ar) u.ar = takeBest('a') || (k && k.era >= 1 || this.rng.f() < .5 ? this.eraBody(k, this.rng.f() < .6 ? 0 : 1, 0) : 0);
    if (!u.hm) u.hm = takeBest('h') || (this.rng.f() < .6 ? this.eraHelm(k, this.rng.f() < .6 ? 0 : 1, 0) : 0);
  },
  // swap in anything better the town armoury holds (old things go back on the rack)
  refit(u) {
    const s = u.s && this.ST(u.s), k = u.k && this.K(u.k); if (!s) return;
    const ranged = this.wantsRanged(u, k);
    if (s.arm && s.arm.length) {
      for (const [key, slot] of [['wp', 'w'], ['ar', 'a'], ['hm', 'h'], ['ch', 'c']]) {
        let bi = -1, bv = Gear.score(u[key]) + .3;
        for (let i = 0; i < s.arm.length; i++) { const K = Gear.K(s.arm[i]); if (!K || K.slot !== slot) continue; if (slot === 'w' && !!K.shot !== ranged && u[key]) continue; const v = Gear.score(s.arm[i]); if (v > bv) { bv = v; bi = i } }
        if (bi >= 0) {
          const nu = s.arm.splice(bi, 1)[0], old = u[key];
          if (old && Gear.q(old) >= 1 && s.arm.length < 14) s.arm.push(old);
          if (old && Gear.lid(old)) this.relicOwner(old, null, s);
          u[key] = nu;
          if (Gear.lid(nu)) this.relicOwner(nu, u);
          if (slot === 'w' && Gear.q(nu) >= 2) this.bio(u, 'arm', nu);
        }
      }
    }
    // the village replaces gear that is two ages old
    if (k && u.wp && !Gear.lid(u.wp)) {
      const W = Gear.K(u.wp), m = Gear.mat(u.wp);
      const old = W.fixed ? (KINDS[KIND[ERA_KIT[k.era].ranged || 'sling']] && Gear.pow(u.wp) < Gear.pow(this.eraWeapon(k, true, 0, 0)) * .7) : ERA_MAT.indexOf(m) >= 0 && ERA_MAT.indexOf(m) < k.era - 1 && MATS[m].pow < MATS[ERA_MAT[k.era]].pow * .75;
      if (old) u.wp = this.eraWeapon(k, ranged, 0, 0);
    }
    if (k && u.ar && !Gear.lid(u.ar) && KINDS[Gear.kind(u.ar)].era < k.era - 1) u.ar = this.eraBody(k, 0, 0);
    if (k && u.hm && !Gear.lid(u.hm) && KINDS[Gear.kind(u.hm)].era < k.era - 1) u.hm = this.eraHelm(k, 0, 0);
  },
  // now and then the village swaps worn-out old tools (and hunters' gear) for ones of the current age
  // swap a job tool for the one this age really uses (harpoon -> net -> rod -> rod and reel ...)
  fixTool(u) {
    if (!u.tl || u.r < 0 || !TOOLS_OF[u.job] || Gear.lid(u.tl)) return;
    const k = u.k && this.K(u.k), ti = toolFor(u.job, k), cur = Gear.kind(u.tl);
    if (ti && cur !== ti) u.tl = Gear.make(ti, KINDS[ti].fixed ? 0 : this.eraMat(k), Gear.q(u.tl) || 1, Gear.mod(u.tl));
  },
  toolUp(u) {
    this.fixTool(u);
    const k = u.k && this.K(u.k); if (!k) return;
    const behind = it => { const m = Gear.mat(it), i = ERA_MAT.indexOf(m); return i >= 0 && i < k.era - 1 && MATS[m].pow < MATS[ERA_MAT[k.era]].pow * .8 };
    if (u.tl && !KINDS[Gear.kind(u.tl)].fixed && behind(u.tl)) u.tl = Gear.make(Gear.kind(u.tl), this.eraMat(k), Gear.q(u.tl) || 1, Gear.mod(u.tl));
    if (u.job === 'hunter' && u.wp && !Gear.lid(u.wp)) {
      const K = Gear.K(u.wp);
      if (k.flags.archers && !K.shot) u.wp = Gear.make(KIND[k.era >= E.iron ? 'longbow' : 'bow'], 0, 1, 0);
      else if (K.shot && K.id === 'bow' && k.era >= E.iron) u.wp = Gear.make(KIND.longbow, 0, 1, 0);
      else if (!K.fixed && behind(u.wp)) u.wp = Gear.make(Gear.kind(u.wp), this.eraMat(k), 1, 0);
    }
  },
  // when someone takes a new job they pick up its tool (and put soldier kit back)
  jobGear(u) {
    if (u.r < 0) return;
    const k = u.k && this.K(u.k), s = u.s && this.ST(u.s);
    if (u.job === 'warrior') { this.kitOut(u); return }
    if (u.job === 'hunter') {
      const F = k ? k.flags : {}, era = k ? k.era : 0;
      if (!u.wp) u.wp = F.archers ? Gear.make(KIND[era >= E.iron ? 'longbow' : 'bow'], 0, 1, 0) : Gear.make(KIND.spear, this.eraMat(k), 1, 0);
      u.tl = 0; return;
    }
    if (u.wp && u.job !== 'leader' && !u.hero && u.job !== 'bandit') { // hand the weapon back to the armoury
      if (s && Gear.q(u.wp) >= 1) { if (!s.arm) s.arm = []; if (s.arm.length < 14) s.arm.push(u.wp) }
      if (Gear.lid(u.wp)) this.relicOwner(u.wp, null, s);
      u.wp = 0;
      if (u.ar && s && Gear.q(u.ar) >= 1 && s.arm && s.arm.length < 14) s.arm.push(u.ar);
      if (u.hm && s && Gear.q(u.hm) >= 1 && s.arm && s.arm.length < 14) s.arm.push(u.hm);
      u.ar = 0; u.hm = 0;
    }
    const ti = toolFor(u.job, k);
    if (ti) { const K = KINDS[ti]; if (!u.tl || Gear.kind(u.tl) !== ti) u.tl = Gear.make(ti, K.fixed ? 0 : this.eraMat(k), this.rng.f() < .3 ? 0 : 1, 0) }
    else if (u.job !== 'leader') u.tl = 0;
  },
  // ---------------- legendary things ----------------
  newRelic(it, maker, k, how) {
    const S = this.S; if (!S.relics) S.relics = [];
    const L = maker ? this.langOf(maker) : k ? this.LG(k.lang) : null, rng = this.rng;
    let word = 'Ur', ep = '';
    for (let t = 0; t < 8; t++) {
      word = L ? Lang.cap((t < 2 && rng.f() < .4 ? L.lex[rng.pick(['sun', 'fire', 'war', 'god', 'king', 'strong', 'star', 'moon'])] : '') || Lang.place(L, rng)) : 'Ur';
      ep = rng.pick(GER ? LEGEND_NAMES.de : LEGEND_NAMES.en);
      if (!S.relics.some(r => r.n.startsWith(word.replace(/'/g, '') + ',') || r.n.endsWith(', ' + ep) && rng.f() < .7)) break;
    }
    const id = S.nid++;
    const R = {id, n: `${word.replace(/'/g, '')}, ${ep}`, it: 0, by: maker ? maker.name : '', k: k ? k.id : 0, kn: k ? k.name : '', y: S.year, how: how || 'forged', own: 0, hist: [], kills: 0, lost: 0};
    S.relics.push(R);
    R.it = Gear.make(Gear.kind(it), Gear.mat(it), 4, Gear.mod(it), id);
    if (S.relics.length > 60) { const i = S.relics.findIndex(r => r.lost); if (i >= 0) S.relics.splice(i, 1) }
    return R;
  },
  relicOwner(it, u, s) {
    const R = this.relic(Gear.lid(it)); if (!R) return;
    if (u) { R.own = u.id; if (R.hist[R.hist.length - 1] !== u.name) R.hist.push(u.name); if (R.hist.length > 8) R.hist.splice(0, R.hist.length - 8); R.at = 0 }
    else { R.own = 0; R.at = s ? s.id : 0; if (!s) R.lost = this.S.year }
  },
  // ---------------- smithing ----------------
  smithWork(u, s) {
    const k = s.k && this.K(s.k), rng = this.rng;
    if (!s.arm) s.arm = [];
    if (s.wood < 3 || s.stone < 3) return;
    s.wood -= 3; s.stone -= 3;
    // what do the soldiers lack most?
    const res = this.res.get(s.id) || [];
    let noW = 0, noA = 0, noH = 0, nW = 0;
    for (const o of res) if (o.job === 'warrior') { nW++; if (!o.wp || Gear.q(o.wp) === 0) noW++; if (!o.ar || Gear.q(o.ar) === 0) noA++; if (!o.hm) noH++ }
    const onRack = sl => s.arm.filter(it => Gear.K(it) && Gear.K(it).slot === sl).length;
    let slot = 'w';
    if (noA > noW && onRack('a') < 3) slot = 'a'; else if (noH > noW && onRack('h') < 3) slot = 'h';
    if (onRack('w') >= 4 && onRack('a') < 4) slot = 'a';
    if (rng.f() < .07) slot = 'c';
    const craft = this.skill(u, 3) + (this.has(u, 'genius') ? 4 : 0) + (this.has(u, 'wise') ? 1 : 0) + (RACES[u.r].id === 'ember' || RACES[u.r].id === 'stone' ? 2 : 0) + u.lvl * .3;
    let q = this.rollQ(5, craft);
    let it;
    const guns = k && ERA_KIT[k.era].guns && k.flags.guns;
    if (slot === 'w') it = this.eraWeapon(k, guns || rng.f() < .34, q, this.rollMod(WEAPON_MODS.filter(m => m !== 'cursed' || rng.f() < .3), .1 + q * .08));
    else if (slot === 'a') it = this.eraBody(k, q, this.rollMod(ARMOR_MODS, .06 + q * .06));
    else if (slot === 'h') it = this.eraHelm(k, q, this.rollMod(ARMOR_MODS, .05 + q * .05)) || this.eraBody(k, q, 0);
    else it = this.eraCharm(k, q, MOD[rng.pick(CHARM_MODS)]);
    this.train(u, 3, .06);
    u.xp += 2;
    // once in a long while, a masterpiece with a name
    const pL = .0025 + Math.max(0, craft - 8) * .0011 + (this.has(u, 'genius') ? .008 : 0);
    if (slot !== 'c' && this.S.year - (this.S.legY ?? -99) >= 4 && rng.f() < pL * (slot === 'w' ? 1 : .25)) { // at most one great work every few years, world-wide
      this.S.legY = this.S.year;
      const R = this.newRelic(it, u, k, 'forged');
      it = R.it; R.at = s.id;
      u.famous = 1; this.bio(u, 'forge', R.n);
      this.log(tr(`${u.name} of ${s.name} forged ${R.n}, a legendary ${Gear.plain(Gear.make(Gear.kind(it), Gear.mat(it), 1)).toLowerCase()}!`, `${u.name} aus ${s.name} schmiedet ${R.n}, ${Gear.plain(Gear.make(Gear.kind(it), Gear.mat(it), 4), true).replace(/^Ein/, 'ein').replace(/^Eine/, 'eine')}!`), {ic: 'forge', k: s.k, x: s.x, y: s.y, big: true});
      this.emit({t: 'era', x: s.x + .5, y: s.y + .5, life: 1.6, c: '#f2b33d'});
    }
    // old stock from earlier ages gets melted down
    const floor = Gear.pow(this.eraWeapon(k, !!guns, 1, 0)) * .85;
    for (let i = s.arm.length - 1; i >= 0; i--) { const x = s.arm[i], X = Gear.K(x); if (X && X.slot === 'w' && !Gear.lid(x) && (Gear.pow(x) < floor || guns && !X.gun)) { s.gold += Gear.value(x) * .3; s.arm.splice(i, 1) } }
    if (s.arm.length >= 14) { const lo = s.arm.reduce((bi, x, i, a) => Gear.score(x) < Gear.score(a[bi]) ? i : bi, 0); s.gold += Gear.value(s.arm[lo]) * .5; s.arm.splice(lo, 1) }
    s.arm.push(it);
    this.emit({t: 'spark', x: u.x + u.dir * .2, y: u.y - .4, life: .5});
  },
  thinkSmith(u, s) {
    const f = s.blds.map(id => this.BL(id)).find(b => b && b.type === 'forge' && b.prog >= 1);
    if (!f) return this.thinkGather(u, s, 'mine');
    u.wk = 'smith'; u.wtime = 6; u.wsp = 1 + this.skill(u, 3) * .02;
    this.goTo(u, f.x + this.rng.int(-1, 1), f.y + 1, 'work') || (u.think = 1);
  },
  // ---------------- looting ----------------
  loot(by, t) {
    if (!by || by.dead || by.r < 0) return;
    // coins and goods
    if (t.r >= 0) {
      if (t.coin) { const c = Math.ceil(t.coin * .6); by.coin = (by.coin || 0) + c; t.coin -= c }
      if (t.bag && t.bag.length && this.rng.f() < .5) { const i = this.rng.int(0, (t.bag.length >> 1) - 1) * 2; Gear.bagAdd(by, t.bag[i], 1) }
      // a better weapon? take it. a legendary one? always.
      const fighter = by.job === 'warrior' || by.hero || by.job === 'bandit' || by.mad;
      if (t.wp && fighter) {
        const leg = Gear.lid(t.wp);
        if (leg || Gear.score(t.wp) > Gear.score(by.wp) + 1.5 && !Gear.lid(by.wp)) {
          const old = by.wp; by.wp = t.wp; t.wp = 0;
          if (leg) { this.relicOwner(by.wp, by); const R = this.relic(leg); if (R) this.log(tr(`${by.name} took ${R.n} from the fallen ${t.name}.`, `${by.name} nimmt ${R.n} vom gefallenen ${t.name}.`), {ic: 'forge', k: by.k, x: by.x, y: by.y}) }
          if (old && Gear.lid(old)) this.relicOwner(old, null, by.s && this.ST(by.s));
          this.bio(by, 'loot', by.wp);
        }
      }
    } else {
      const A = ANIMALS[t.a];
      if (A.id === 'woolly' || A.id === 'antler') Gear.bagAdd(by, GOOD.pelt);
      else if (A.id === 'prowler') { Gear.bagAdd(by, GOOD.fang); if (!by.ch && this.rng.f() < .15) by.ch = Gear.make(KIND.fangs, MAT.bone, 1, MOD[this.rng.pick(['keen', 'lucky'])]) }
      else if (A.id === 'crab') Gear.bagAdd(by, GOOD.shell);
      else if (A.boss) this.bossLoot(by, t);
    }
  },
  bossLoot(by, t) {
    const dr = t.a === DRAKE, k = by.k && this.K(by.k), rng = this.rng;
    Gear.bagAdd(by, dr ? GOOD.scale : GOOD.shard, 2);
    const ranged = by.wp && Gear.K(by.wp).shot;
    let base;
    if (ranged && k && k.era >= E.powder) base = this.eraWeapon(k, true, 4, MOD[dr ? 'flaming' : 'heavy']);
    else base = Gear.make(KIND[dr ? 'saber' : 'mace'], dr ? MAT.drake : MAT.titan, 4, MOD[dr ? 'flaming' : 'heavy']);
    if (k && k.era >= E.wires && !ranged) base = Gear.make(KIND.blade, dr ? MAT.drake : MAT.titan, 4, MOD[dr ? 'flaming' : 'heavy']);
    const R = this.newRelic(base, by, k, dr ? 'drake' : 'titan');
    if (by.wp && Gear.lid(by.wp)) this.relicOwner(by.wp, null, by.s && this.ST(by.s));
    by.wp = R.it; this.relicOwner(R.it, by);
    this.bio(by, 'loot', R.it);
    this.log(tr(`From the remains of the beast, ${by.name} made ${R.n}.`, `Aus den Resten der Bestie macht ${by.name} ${R.n}.`), {ic: 'forge', k: by.k, x: by.x, y: by.y});
  },
  // what happens to someone's things when they die
  dropGear(t) {
    if (t.r < 0) return;
    const s = t.s && this.ST(t.s);
    for (const key of ['wp', 'ar', 'hm', 'ch']) {
      const it = t[key]; if (!it) continue;
      if (Gear.lid(it)) {
        // heirlooms go to the family or the town armoury
        const kid = s && (this.res.get(s.id) || []).find(o => !o.dead && o.parents && o.parents.includes(t.id) && o.age >= o.adult);
        const mate = t.mate && this.U(t.mate);
        const heir = kid || (mate && !mate.dead ? mate : null);
        if (heir && !heir[key]) { heir[key] = it; this.relicOwner(it, heir); this.bio(heir, 'heir', it) }
        else if (s) { if (!s.arm) s.arm = []; s.arm.push(it); this.relicOwner(it, null, s) }
        else this.relicOwner(it, null, null);
      } else if (s && Gear.q(it) >= 2 && this.rng.f() < .5) { if (!s.arm) s.arm = []; if (s.arm.length < 14) s.arm.push(it) }
      t[key] = 0;
    }
    if (t.coin && s) { s.gold += t.coin; t.coin = 0 }
  },
  // ---------------- small daily life: bags, coins, healing ----------------
  pocket(u, what) { // called when work is done
    const rng = this.rng;
    switch (what) {
      case 'forage': if (rng.f() < .14) Gear.bagAdd(u, GOOD.herbs); else if (rng.f() < .1) Gear.bagAdd(u, GOOD.ration); break;
      case 'farm': if (rng.f() < .06) Gear.bagAdd(u, GOOD.seeds); else if (rng.f() < .1) Gear.bagAdd(u, GOOD.ration); break;
      case 'mine': if (rng.f() < .035) { Gear.bagAdd(u, GOOD.gem); this.bio(u, 'gem') } else if (rng.f() < .1) Gear.bagAdd(u, GOOD.ore); break;
      case 'fish': if (rng.f() < .2) Gear.bagAdd(u, GOOD.fish); else if (rng.f() < .05) Gear.bagAdd(u, GOOD.shell); break;
      case 'study': if (rng.f() < .12) Gear.bagAdd(u, GOOD.scroll); break;
      case 'pray': if (rng.f() < .12) Gear.bagAdd(u, GOOD.candle); break;
    }
  },
  wage(u, s) { // a coin for a day's work, and sometimes they sell what they found
    u.coin = (u.coin || 0) + 1;
    if (u.bag && u.bag.length && this.rng.f() < .12) {
      for (let i = 0; i < u.bag.length; i += 2) {
        const G = GOODS[u.bag[i]];
        if (G.id === 'herbs' || G.id === 'ration') continue;
        const n = u.bag[i + 1], v = G.val * n;
        u.coin += Math.ceil(v * .7); s.gold += v * .3; u.bag.splice(i, 2);
        break;
      }
    }
    // rich folk buy a charm now and then
    if (!u.ch && u.coin > 30 && this.rng.f() < .05) {
      u.coin -= 25;
      u.ch = this.eraCharm(u.k && this.K(u.k), this.rng.f() < .7 ? 1 : 2, MOD[this.rng.pick(CHARM_MODS)]);
      this.bio(u, 'buy', u.ch);
    }
  },
  selfCare(u) { // herbs when hurt, charms that mend
    if (u.hp < u.mhp * .45 && Gear.bagTake(u, GOOD.herbs)) { u.hp = Math.min(u.mhp, u.hp + u.mhp * .35); this.emit({t: 'heal', x: u.x, y: u.y - .7, life: .9}) }
    if (u.hp < u.mhp && Gear.hasMod(u, 'vigor')) u.hp = Math.min(u.mhp, u.hp + u.mhp * .01);
  },
  // ---------------- outlaws ----------------
  makeBandits(x, y, n, race) {
    const rng = this.rng, M = this.S.M, out = [];
    const r = race ?? rng.int(0, RACES.length - 1);
    let boss = null;
    for (let m = 0; m < n; m++) {
      const xx = clamp((x + rng.int(-1, 1)) | 0, 1, M.W - 2), yy = clamp((y + rng.int(-1, 1)) | 0, 1, M.H - 2);
      const u = this.mkUnit(r, xx, yy, {age: rng.range(18, Math.max(24, RACES[r].stats.life * .3))});
      u.job = 'bandit'; u.k = 0; u.s = 0; u.hx = x; u.hy = y;
      const era = this.S.kings.reduce((m2, k) => Math.max(m2, k.era), 0), fake = {era: Math.max(0, era - 1), flags: {archers: 1, guns: era >= E.powder, laser: 0}};
      u.wp = this.eraWeapon(fake, rng.f() < .3, rng.f() < .5 ? 0 : 1, rng.f() < .15 ? MOD.cursed : 0);
      if (rng.f() < .5) u.ar = this.eraBody(fake, 0, 0);
      u.coin = rng.int(2, 12);
      if (!boss) { boss = u; u.lvl = 3; u.mhp *= 1.25; u.hp = u.mhp; this.addTrait(u, 'cruel') }
      u.band = boss.id;
      this.bio(u, 'outlaw');
      out.push(u);
    }
    return out;
  },
  thinkBandit(u) {
    const rng = this.rng;
    // look for easy prey: people outside town walls, traders on the road
    let prey = null, bd = 1e9;
    this.near(u.x, u.y, 9, (o, d2) => { if (o.r >= 0 && o.k && !o.dead && o.job !== 'warrior' && d2 < bd) { bd = d2; prey = o } });
    if (prey && rng.f() < .7) { u.tgt = prey.id; u.st = 'fight'; u.path = null; return }
    // drift around the camp, sometimes raid a town
    if (rng.f() < .04) {
      let best = null, bv = 1e9;
      for (const s of this.S.setts) { const d = Math.hypot(s.x - u.hx, s.y - u.hy); if (d < 30 && d < bv) { bv = d; best = s } }
      if (best) { u.hx = best.x + rng.int(-6, 6); u.hy = best.y + rng.int(-6, 6) }
    }
    this.goTo(u, u.hx + rng.int(-4, 4), u.hy + rng.int(-4, 4), 'idle') || this.wander(u, 4);
  },
});

// ================= stats people show in their sheet =================
const Stats = {
  of(u) {
    const k = u.k && Sim.K(u.k), hand = Gear.hand(u), K = hand ? Gear.K(hand) : null;
    const base = Sim.damageBase(u);
    const cd = Sim.cooldown(u, K && K.shot);
    return {
      dmg: [base * .8, base * 1.2], aps: 1 / cd, rng: Sim.range(u),
      arm: Math.round((1 - Sim.armor(u)) * 100), crit: Math.round(Sim.critChance(u) * 100), dodge: Math.round(Sim.dodge(u) * 100),
      spd: Sim.speed ? Sim.speed(u) : u.spd, int: u.int * (1 + Gear.modOf(u, 'int') * 0 + (Gear.hasMod(u, 'wit') ? .25 : 0)),
    };
  },
};
