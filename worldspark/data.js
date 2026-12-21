'use strict';
// ===== Worldspark: all the game's content tables =====

// ---- biomes (ground types). trees live on top in their own layer ----
const B = {DEEP:0, OCEAN:1, SHALLOW:2, BEACH:3, GRASS:4, FOREST:5, JUNGLE:6, SAVANNA:7, DESERT:8, SWAMP:9, TAIGA:10, TUNDRA:11, SNOW:12, HILLS:13, MOUNTAIN:14, PEAK:15, ASH:16, LAVA:17};
const BIOMES = [
  // name, ground colour, walk cost (0 = can't walk), settle value, farm value, tree kind, max trees
  {name:'Deep sea',    col:[22,52,92],    cost:0,   settle:0,   farm:0,   tree:null},
  {name:'Ocean',       col:[30,78,128],   cost:0,   settle:0,   farm:0,   tree:null},
  {name:'Shallows',    col:[52,128,160],  cost:0,   settle:0,   farm:0,   tree:null},
  {name:'Beach',       col:[226,206,150], cost:1.1, settle:.55, farm:.25, tree:'palm',   trees:1},
  {name:'Meadow',      col:[122,176,82],  cost:1,   settle:1,   farm:1,   tree:'round',  trees:1},
  {name:'Woodland',    col:[84,144,70],   cost:1.3, settle:.8,  farm:.75, tree:'round',  trees:3},
  {name:'Jungle',      col:[58,128,64],   cost:1.6, settle:.55, farm:.65, tree:'jungle', trees:3},
  {name:'Savanna',     col:[196,182,98],  cost:1,   settle:.8,  farm:.6,  tree:'acacia', trees:1},
  {name:'Desert',      col:[230,196,128], cost:1.2, settle:.3,  farm:.12, tree:'cactus', trees:1},
  {name:'Marsh',       col:[96,124,82],   cost:1.8, settle:.4,  farm:.5,  tree:'willow', trees:2},
  {name:'Pine forest', col:[92,128,96],   cost:1.4, settle:.6,  farm:.4,  tree:'pine',   trees:3},
  {name:'Tundra',      col:[164,172,148], cost:1.2, settle:.35, farm:.18, tree:'pine',   trees:1},
  {name:'Snowfield',   col:[236,242,246], cost:1.5, settle:.18, farm:.02, tree:'snowpine', trees:1},
  {name:'Hills',       col:[146,150,98],  cost:1.6, settle:.7,  farm:.45, tree:'pine',   trees:1},
  {name:'Mountain',    col:[134,124,114], cost:3.2, settle:.12, farm:.05, tree:'pine',   trees:1},
  {name:'Peak',        col:[220,224,232], cost:0,   settle:0,   farm:0,   tree:null},
  {name:'Ashland',     col:[82,74,72],    cost:1.2, settle:.3,  farm:.25, tree:null},
  {name:'Lava',        col:[232,92,32],   cost:0,   settle:0,   farm:0,   tree:null},
];
const isWaterB = b => b <= 2;

// ---- the eight peoples (all original) ----
// hp, str (damage), spd (tiles/s), int (research), fert (births), life (years), aggr (war-hungry), dipl (friendly), faith, build (builder speed), house (people per house)
const RACES = [
  {id:'hearth', name:'Hearthfolk', one:'Hearthling', col:'#f0a86a',
    skin:'#f1c29a', skin2:'#c98d62', cloth:'#5b7bb0', eye:'#2b2420',
    desc:'Round-cheeked all-rounders. Settle anywhere, learn steadily, get along with most.',
    stats:{hp:100, str:10, spd:1.0, int:1.0, fert:1.0, life:72, aggr:.5, dipl:.6, faith:.5, build:1.0, house:5},
    likes:[B.GRASS, B.FOREST, B.SAVANNA, B.HILLS], style:'gable', special:'Adaptable: no unhappy lands', ruler:['Chief','King','King','King','Monarch','Chancellor','President','First Speaker']},
  {id:'moss', name:'Mossfolk', one:'Mossling', col:'#7cc46a',
    skin:'#8fca7a', skin2:'#5c9a52', cloth:'#c9a35a', eye:'#20301a',
    desc:'Gentle plant people with leaf hair. Live for ages, farm like no one else, hate war.',
    stats:{hp:90, str:7, spd:.85, int:1.1, fert:.85, life:150, aggr:.18, dipl:.85, faith:.8, build:.9, house:6},
    likes:[B.FOREST, B.JUNGLE, B.SWAMP, B.GRASS], style:'dome', special:'Green thumb: fields grow twice as much', ruler:['Root Elder','Grove Elder','Grove Elder','High Elder','High Elder','Warden','Warden','Eternal Bloom']},
  {id:'ember', name:'Emberkin', one:'Emberling', col:'#ff6a3d',
    skin:'#e8664a', skin2:'#a83a2a', cloth:'#3a2a2a', eye:'#ffd24a',
    desc:'Fire-blooded lizard folk. Love deserts and volcanoes, born for war and metalwork.',
    stats:{hp:110, str:14, spd:1.1, int:.9, fert:1.1, life:56, aggr:.85, dipl:.3, faith:.6, build:1.0, house:5},
    likes:[B.DESERT, B.SAVANNA, B.ASH, B.HILLS], style:'flat', special:'Forge-blooded: weapons hit 20% harder', ruler:['Firebrand','Warlord','Warlord','Flame Lord','Flame Lord','Iron Consul','Supreme Ember','Sun Tyrant']},
  {id:'tide', name:'Tidefolk', one:'Tideling', col:'#3fc1c9',
    skin:'#7fc6cf', skin2:'#3f8f9e', cloth:'#e8d7a8', eye:'#16303a',
    desc:'Webbed amphibians of the coasts. Swim from birth, best sailors and traders.',
    stats:{hp:95, str:9, spd:1.0, int:1.05, fert:1.2, life:66, aggr:.38, dipl:.8, faith:.5, build:1.0, house:5},
    likes:[B.BEACH, B.SWAMP, B.GRASS, B.JUNGLE], style:'stilt', swim:true, special:'Swimmers: cross water without boats', ruler:['Tide-Caller','Tide-Speaker','Tide-Speaker','Sea Regent','Sea Regent','Admiral','Grand Admiral','Ocean Mind']},
  {id:'stone', name:'Stonebacks', one:'Stoneback', col:'#a7a29a',
    skin:'#b4ab9a', skin2:'#7b7266', cloth:'#7a4b38', eye:'#1c1a18',
    desc:'Shell-backed mountain folk. Slow to grow, nearly impossible to kill, master builders.',
    stats:{hp:175, str:13, spd:.72, int:.95, fert:.6, life:125, aggr:.45, dipl:.5, faith:.4, build:1.5, house:4},
    likes:[B.HILLS, B.MOUNTAIN, B.TUNDRA, B.TAIGA], style:'block', special:'Stone shells: take 30% less damage', ruler:['Deep Elder','Mountain Lord','Mountain Lord','Under-King','Under-King','Iron Steward','Core Steward','Bedrock Prime']},
  {id:'sky', name:'Skylings', one:'Skyling', col:'#8fb6ff',
    skin:'#d9e3f0', skin2:'#9fb2cc', cloth:'#3d5aa8', eye:'#1a2440', beak:'#f2b33d',
    desc:'Feathered thinkers of the high hills. Quick, clever and a bit fragile.',
    stats:{hp:76, str:8, spd:1.4, int:1.3, fert:.9, life:62, aggr:.35, dipl:.65, faith:.55, build:1.0, house:5},
    likes:[B.HILLS, B.GRASS, B.TAIGA, B.MOUNTAIN], style:'spire', special:'Swift wings: fastest walkers in the world', ruler:['Nest Sage','Sky Sage','Sky Sage','Wind Regent','Wind Regent','Aero Chancellor','Aero Chancellor','Star Sage']},
  {id:'glim', name:'Glimmers', one:'Glimmer', col:'#c79bff',
    skin:'#cdb6ff', skin2:'#8f6fd6', cloth:'#3a2d5c', eye:'#ffffff',
    desc:'Tiny crystal sprites from the cold peaks. Weak bodies, brilliant minds, very few kids.',
    stats:{hp:62, str:5, spd:1.15, int:1.75, fert:.55, life:210, aggr:.22, dipl:.72, faith:.9, build:.9, house:6},
    likes:[B.SNOW, B.TUNDRA, B.MOUNTAIN, B.TAIGA], style:'crystal', special:'Crystal minds: research the fastest', ruler:['Prism','Prism','High Prism','High Prism','Lumen','Lumen','Radiant','Singularity']},
  {id:'tusk', name:'Tuskers', one:'Tusker', col:'#c8875a',
    skin:'#b98a6c', skin2:'#83583e', cloth:'#6a4a2c', eye:'#2a160c', tusk:'#f3ead2',
    desc:'Big boar folk with tusks. Breed fast, hit very hard, think slowly.',
    stats:{hp:145, str:16, spd:.95, int:.7, fert:1.55, life:46, aggr:.9, dipl:.25, faith:.45, build:1.1, house:6},
    likes:[B.SAVANNA, B.GRASS, B.TAIGA, B.SWAMP], style:'tent', special:'Big litters: kingdoms grow very fast', ruler:['Big Tusk','Warchief','Warchief','Tusk King','Tusk King','Boss','Grand Boss','Iron Boss']},
];
const RACE_BY_ID = Object.fromEntries(RACES.map((r, i) => [r.id, i]));

// ---- animals ----
const ANIMALS = [
  {id:'woolly', name:'Woolly', col:'#f2eee4', hp:30, spd:.8, prey:true, food:6, likes:[B.GRASS, B.HILLS, B.TUNDRA], desc:'Fluffy grazers. Tasty.'},
  {id:'antler', name:'Antlerbuck', col:'#b07a4c', hp:40, spd:1.4, prey:true, food:8, likes:[B.FOREST, B.TAIGA, B.GRASS], desc:'Fast forest deer with big antlers.'},
  {id:'prowler', name:'Prowler', col:'#6c7680', hp:70, spd:1.35, prey:false, str:12, likes:[B.FOREST, B.TAIGA, B.TUNDRA, B.HILLS], desc:'Grey pack hunters. Eat woollies, sometimes people.'},
  {id:'crab', name:'Shellcrab', col:'#e0663e', hp:25, spd:.7, prey:true, food:4, likes:[B.BEACH], desc:'Beach crabs. Tidefolk snack.'},
  {id:'titan', name:'Crag Titan', col:'#857868', hp:6500, spd:.6, prey:false, str:55, boss:true, likes:[], desc:'A walking mountain with magma veins. It stomps towns flat until an army brings it down.'},
  {id:'drake', name:'Ember Drake', col:'#c8452e', hp:2600, spd:1, prey:false, str:34, boss:true, flier:true, likes:[], desc:'A winged fire-lizard. It circles towns and sets roofs ablaze until archers shoot it down.'},
];
const TITAN = ANIMALS.findIndex(A => A.id === 'titan'), DRAKE = ANIMALS.findIndex(A => A.id === 'drake');

// ---- eras and technology ----
// vt = which look the buildings, boats and machines use (8 looks shared by 12 ages)
const ERAS = [
  {id:'stone',  name:'Stone Age',       short:'Stone',   col:'#b8a58a', vt:0, de:'Steinzeit',      deS:'Stein'},
  {id:'copper', name:'Copper Age',      short:'Copper',  col:'#d9774a', vt:0, de:'Kupferzeit',     deS:'Kupfer', late:1},
  {id:'bronze', name:'Bronze Age',      short:'Bronze',  col:'#e0964a', vt:1, de:'Bronzezeit',     deS:'Bronze'},
  {id:'iron',   name:'Iron Age',        short:'Iron',    col:'#9aa6b2', vt:2, de:'Eisenzeit',      deS:'Eisen'},
  {id:'steel',  name:'Age of Steel',    short:'Steel',   col:'#cfd9e4', vt:3, de:'Stahlzeit',      deS:'Stahl'},
  {id:'sail',   name:'Age of Sails',    short:'Sails',   col:'#e8d6a8', vt:3, de:'Segelzeit',      deS:'Segel', late:1},
  {id:'powder', name:'Age of Powder',   short:'Powder',  col:'#d9b48a', vt:4, de:'Pulverzeit',     deS:'Pulver'},
  {id:'steam',  name:'Age of Steam',    short:'Steam',   col:'#c9a07a', vt:5, de:'Dampfzeit',      deS:'Dampf'},
  {id:'wires',  name:'Age of Wires',    short:'Wires',   col:'#6fc3ef', vt:6, de:'Kabelzeit',      deS:'Kabel'},
  {id:'atom',   name:'Atomic Age',      short:'Atomic',  col:'#9be06a', vt:6, de:'Atomzeit',       deS:'Atom', late:1},
  {id:'signal', name:'Age of Signals',  short:'Signals', col:'#5ad8c8', vt:7, de:'Signalzeit',     deS:'Signal', late:1},
  {id:'star',   name:'Star Age',        short:'Star',    col:'#c4a2ff', vt:7, de:'Sternenzeit',    deS:'Sterne'},
];
const E = Object.fromEntries(ERAS.map((e, i) => [e.id, i])); // E.powder = 6 etc.
const vtOf = era => ERAS[Math.max(0, Math.min(ERAS.length - 1, era | 0))].vt;
// 4 discoveries per age. f = what it unlocks. [name, what it does, effect, German name, German text]
const TECHS = [
  ['Fire', 'warmth and cooked food', {food:.1}, 'Feuer', 'Wärme und gekochtes Essen'],
  ['Stone Tools', 'better gathering', {gather:.15}, 'Steinwerkzeug', 'besseres Sammeln'],
  ['Mysticism', 'the first prophets can appear', {religion:1}, 'Mystik', 'die ersten Propheten können auftauchen'],
  ['Farming', 'fields around villages', {fields:1}, 'Ackerbau', 'Felder rund um die Dörfer'],
  ['Pottery', 'jars keep the harvest fresh', {food:.08}, 'Töpferei', 'Krüge halten die Ernte frisch'],
  ['Herding', 'tame woollies give milk and wool', {food:.07}, 'Viehzucht', 'zahme Wollis geben Milch und Wolle'],
  ['Copper Smelting', 'the first smiths and forges', {forge:1}, 'Kupferschmelze', 'die ersten Schmiede und Schmieden'],
  ['Weaving', 'cloth, nets and sacks', {gather:.08}, 'Weben', 'Stoff, Netze und Säcke'],
  ['Bronze Working', 'bronze swords, barracks', {barracks:1}, 'Bronzeguss', 'Bronzeschwerter, Kasernen'],
  ['Archery', 'warriors use bows', {archers:1}, 'Bogenschießen', 'Krieger benutzen Bögen'],
  ['Writing', 'libraries and scholars', {library:1}, 'Schrift', 'Bibliotheken und Gelehrte'],
  ['The Wheel', 'traders travel faster', {trade:1}, 'Das Rad', 'Händler reisen schneller'],
  ['Iron Working', 'iron blades and tools', {gather:.1}, 'Eisenschmieden', 'Eisenklingen und Werkzeuge'],
  ['Masonry', 'stone walls and towers', {tower:1}, 'Steinbau', 'Steinmauern und Türme'],
  ['Sailing', 'boats: colonize other islands', {sail:1}, 'Segeln', 'Boote: andere Inseln besiedeln'],
  ['Currency', 'markets and real trade', {market:1}, 'Geld', 'Märkte und echter Handel'],
  ['Steel', 'steel blades, tougher armour', {armor:1}, 'Stahl', 'Stahlklingen, härtere Rüstung'],
  ['Philosophy', 'scholars think faster', {research:.2}, 'Philosophie', 'Gelehrte denken schneller'],
  ['Castles', 'mighty town halls', {castle:1}, 'Burgen', 'mächtige Rathäuser'],
  ['Medicine', 'people live longer', {life:.15}, 'Medizin', 'die Leute leben länger'],
  ['Navigation', 'big ships cross oceans', {ocean:1}, 'Navigation', 'große Schiffe überqueren Ozeane'],
  ['Banking', 'gold works for you', {trade:.3}, 'Bankwesen', 'Gold arbeitet für dich'],
  ['Optics', 'lenses and spyglasses', {research:.12}, 'Optik', 'Linsen und Fernrohre'],
  ['Clockwork', 'gears make work easier', {build:.15}, 'Uhrwerk', 'Zahnräder machen die Arbeit leichter'],
  ['Gunpowder', 'muskets and cannons', {guns:1}, 'Schießpulver', 'Musketen und Kanonen'],
  ['Printing', 'ideas spread fast', {research:.2}, 'Buchdruck', 'Ideen verbreiten sich schnell'],
  ['Astronomy', 'star charts and observatories', {research:.12}, 'Astronomie', 'Sternkarten und Sternwarten'],
  ['Chemistry', 'better medicine and dyes', {life:.05}, 'Chemie', 'bessere Medizin und Farben'],
  ['Steam Power', 'factories and steamships', {factory:1}, 'Dampfkraft', 'Fabriken und Dampfschiffe'],
  ['Rifling', 'rifles that hit from far', {range:1}, 'Gezogene Läufe', 'Gewehre, die weit treffen'],
  ['Railways', 'everyone moves faster', {speed:.15}, 'Eisenbahn', 'alle kommen schneller voran'],
  ['Vaccines', 'plagues lose their teeth', {plague:1}, 'Impfungen', 'Seuchen verlieren ihren Schrecken'],
  ['Electricity', 'lights in every window', {research:.15}, 'Elektrizität', 'Licht in jedem Fenster'],
  ['Engines', 'armoured war machines', {tanks:1}, 'Motoren', 'gepanzerte Kriegsmaschinen'],
  ['Flight', 'scouts in the sky', {speed:.1, flight:1}, 'Fliegen', 'Späher am Himmel'],
  ['Radio', 'news crosses the world in a blink', {research:.12}, 'Funk', 'Nachrichten fliegen um die Welt'],
  ['Atomic Theory', 'the tiny world inside things', {research:.15}, 'Atomlehre', 'die winzige Welt in allen Dingen'],
  ['Antibiotics', 'wounds and plagues heal', {life:.1}, 'Antibiotika', 'Wunden und Seuchen heilen'],
  ['Plastics', 'cheap things for everyone', {build:.2}, 'Kunststoff', 'billige Sachen für alle'],
  ['Rocketry', 'the first rockets', {speed:.05}, 'Raketen', 'die ersten Raketen'],
  ['Computers', 'research explodes', {research:.3}, 'Computer', 'die Forschung explodiert'],
  ['Satellites', 'eyes above the world', {research:.15}, 'Satelliten', 'Augen über der Welt'],
  ['Networks', 'the whole world trades at once', {trade:.4}, 'Netzwerke', 'die ganze Welt handelt gleichzeitig'],
  ['Genetics', 'super crops', {food:.2}, 'Genetik', 'Super-Ernten'],
  ['Lasers', 'laser rifles', {laser:1}, 'Laser', 'Lasergewehre'],
  ['Fusion', 'endless power', {food:.3}, 'Kernfusion', 'Energie ohne Ende'],
  ['Robotics', 'robot builders', {build:.5}, 'Robotik', 'Roboter-Baumeister'],
  ['Starflight', 'the Ark to the stars', {ascend:1}, 'Sternenflug', 'die Arche zu den Sternen'],
];
// knowledge needed for tech n (0-based): grows slowly
const techCost = n => Math.round(24 * Math.pow(1.115, n) + n * 18);

// ---- personal traits ----
const TRAITS = {
  strong:{name:'Strong', good:true, str:1.3, txt:'+30% damage'}, weak:{name:'Weak', str:.75, txt:'-25% damage'},
  swift:{name:'Swift', good:true, spd:1.25, txt:'+25% speed'}, slow:{name:'Sluggish', spd:.8, txt:'-20% speed'},
  wise:{name:'Wise', good:true, int:1.4, txt:'+40% smarts'}, dim:{name:'Dim', int:.7, txt:'-30% smarts'},
  tough:{name:'Tough', good:true, hp:1.3, txt:'+30% health'}, frail:{name:'Frail', hp:.75, txt:'-25% health'},
  brave:{name:'Brave', good:true, str:1.1, txt:'never flees'}, coward:{name:'Coward', txt:'runs from fights'},
  pious:{name:'Pious', good:true, txt:'often becomes a priest'}, greedy:{name:'Greedy', txt:'loves trading'},
  kind:{name:'Kind', good:true, txt:'makes neighbours like the kingdom'}, cruel:{name:'Cruel', txt:'makes neighbours hate the kingdom'},
  lucky:{name:'Lucky', good:true, txt:'dodges 1 in 5 hits'}, genius:{name:'Genius', good:true, int:2.2, txt:'huge research bonus'},
  ancient:{name:'Long-lived', good:true, life:1.35, txt:'lives 35% longer'}, fertile:{name:'Big family', txt:'more kids in town'},
  ambitious:{name:'Ambitious', txt:'may start a rebellion'}, charming:{name:'Charming', good:true, txt:'great diplomat'},
  bloodthirsty:{name:'Bloodthirsty', str:1.15, txt:'pushes for war'}, peaceful:{name:'Peaceful', good:true, txt:'pushes for peace'},
  // god-given
  blessed:{name:'Blessed', good:true, god:true, str:1.4, hp:1.4, spd:1.15, int:1.3, txt:'touched by the gods'},
  cursed:{name:'Cursed', god:true, str:.7, hp:.7, spd:.85, txt:'the gods hate them'},
  immortal:{name:'Immortal', god:true, good:true, txt:'never ages'},
  hero:{name:'Legend', god:true, good:true, str:1.8, hp:2.2, txt:'a living legend'},
  mad:{name:'Mad', god:true, txt:'attacks everyone'},
  prophet:{name:'Prophet', good:true, txt:'founded a faith'},
};
const NORMAL_TRAITS = ['strong','weak','swift','slow','wise','dim','tough','frail','brave','coward','pious','greedy','kind','cruel','lucky','ancient','fertile','ambitious','charming','bloodthirsty','peaceful'];
const OPPOSITE = {strong:'weak', weak:'strong', swift:'slow', slow:'swift', wise:'dim', dim:'wise', tough:'frail', frail:'tough', brave:'coward', coward:'brave', kind:'cruel', cruel:'kind', bloodthirsty:'peaceful', peaceful:'bloodthirsty'};

// ---- jobs ----
const JOBS = {
  child:{name:'Child', icon:'child'}, gatherer:{name:'Gatherer', icon:'basket'}, farmer:{name:'Farmer', icon:'hoe'},
  woodcutter:{name:'Woodcutter', icon:'axe'}, miner:{name:'Miner', icon:'pick'}, builder:{name:'Builder', icon:'hammer'},
  hunter:{name:'Hunter', icon:'spear'}, fisher:{name:'Fisher', icon:'rod'},
  warrior:{name:'Warrior', icon:'sword'}, priest:{name:'Priest', icon:'staff'}, scholar:{name:'Scholar', icon:'book'},
  trader:{name:'Trader', icon:'bag'}, leader:{name:'Ruler', icon:'crown'}, settler:{name:'Settler', icon:'flag'},
  wanderer:{name:'Wanderer', icon:'none'}, smith:{name:'Smith', icon:'hammer'}, bandit:{name:'Outlaw', icon:'sword'},
};

// ---- buildings ----
// size in tiles (drawn), cost, hp, era needed (by tech flag), and what it gives
const BUILD = {
  hall:   {name:'Town hall',  wood:0,  stone:0,  hp:400},
  house:  {name:'House',      wood:10, stone:0,  hp:120},
  temple: {name:'Temple',     wood:20, stone:20, hp:250, need:'religion'},
  library:{name:'Library',    wood:25, stone:15, hp:200, need:'library'},
  barracks:{name:'Barracks',  wood:30, stone:10, hp:300, need:'barracks'},
  forge:  {name:'Forge',      wood:20, stone:25, hp:250, need:'forge'},
  market: {name:'Market',     wood:30, stone:10, hp:200, need:'market'},
  tower:  {name:'Watchtower', wood:10, stone:35, hp:450, need:'tower'},
  dock:   {name:'Harbour',    wood:35, stone:5,  hp:200, need:'sail'},
  factory:{name:'Factory',    wood:20, stone:50, hp:400, need:'factory'},
  wonder: {name:'Wonder',     wood:120,stone:160,hp:1500},
};
// one wonder per age; a rich capital builds the one of its age. fx = what it does
const WONDERS = [
  {name:'Standing Stones', desc:'+faith, people are happier', de:'Steinkreis', deD:'+Glaube, die Leute sind glücklicher', fx:{happy:.05}},
  {name:'Great Kiln', desc:'+food', de:'Großer Brennofen', deD:'+Essen', fx:{food:.1}},
  {name:'Great Ziggurat', desc:'+knowledge', de:'Große Zikkurat', deD:'+Wissen', fx:{research:.15}},
  {name:'Bronze Colossus', desc:'+trade', de:'Bronzekoloss', deD:'+Handel', fx:{trade:.3}},
  {name:'Sky Cathedral', desc:'+faith, holy wars', de:'Himmelskathedrale', deD:'+Glaube, heilige Kriege', fx:{happy:.05}},
  {name:'Lantern of the Waves', desc:'+trade, ships come home', de:'Laterne der Wellen', deD:'+Handel, Schiffe finden heim', fx:{trade:.3}},
  {name:'Grand Observatory', desc:'+knowledge', de:'Große Sternwarte', deD:'+Wissen', fx:{research:.2}},
  {name:'Iron Clocktower', desc:'+building speed', de:'Eiserner Uhrturm', deD:'+Baugeschwindigkeit', fx:{build:.25}},
  {name:'Signal Spire', desc:'+knowledge, +trade', de:'Signalturm', deD:'+Wissen, +Handel', fx:{research:.2, trade:.2}},
  {name:'Sun Furnace', desc:'+food, +knowledge', de:'Sonnenofen', deD:'+Essen, +Wissen', fx:{food:.15, research:.1}},
  {name:'Dream Archive', desc:'+knowledge, people are happier', de:'Traumarchiv', deD:'+Wissen, glücklichere Leute', fx:{research:.2, happy:.05}},
  {name:'Star Ark', desc:'the way to the stars', de:'Sternenarche', deD:'der Weg zu den Sternen', fx:{}},
];

// ---- religion ----
const SYMBOLS = ['sun','moon','tree','flame','wave','star','eye','mountain','spiral','hand'];
const TENETS = {
  peace:{name:'Vow of Peace', txt:'followers hate starting wars', aggr:-.35},
  holywar:{name:'Holy War', txt:'wars against other faiths', aggr:.3},
  nature:{name:'Green Bond', txt:'forests regrow faster'},
  ancestors:{name:'Ancestor Rites', txt:'old folk are honoured, rulers live longer', life:.08},
  harvest:{name:'Harvest Blessing', txt:'+20% food', food:.2},
  knowledge:{name:'Seekers of Truth', txt:'+20% research', research:.2},
  sea:{name:'Sea Covenant', txt:'+trade, loves sailors'},
  fertility:{name:'Fertility Rites', txt:'+30% births', fert:.3},
  zeal:{name:'Missionary Zeal', txt:'spreads twice as fast'},
  fasting:{name:'Fasting', txt:'eats 20% less food'},
  sacrifice:{name:'Blood Offerings', txt:'warriors fight harder', str:.15},
  tolerance:{name:'Open Arms', txt:'likes other faiths too'},
};
const RELIGION_FORMS = ['The Way of #G', 'Children of #G', 'Faith of the #S', 'The #G Covenant', 'Order of the #A #S', '#G\'s Light', 'The #S Path', 'Church of #G', 'Song of #G', 'The Veil of #G'];
const SYMBOL_WORDS = {sun:'Sun', moon:'Moon', tree:'Great Tree', flame:'Flame', wave:'Tide', star:'Star', eye:'Eye', mountain:'Mountain', spiral:'Spiral', hand:'Open Hand'};
const ADJ = ['Silver','Golden','Seventh','Hidden','Eternal','Burning','Quiet','Endless','Twin','First','Last','Crimson','Pale','Rising'];

// ---- culture ----
const CULTURE = {
  martial:{name:'Martial', txt:'loves war and big armies', aggr:.25},
  mercantile:{name:'Mercantile', txt:'traders everywhere', trade:.5},
  scholarly:{name:'Scholarly', txt:'books over swords', research:.25},
  pious:{name:'Devout', txt:'temples first', faith:.4},
  seafaring:{name:'Seafaring', txt:'boats and harbours', sail:1},
  artisan:{name:'Artistic', txt:'great works and wonders', art:1},
  agrarian:{name:'Agrarian', txt:'fields and big families', food:.2},
  expansionist:{name:'Expansionist', txt:'founds many towns', expand:1},
  isolationist:{name:'Isolationist', txt:'keeps to itself', dipl:-.3},
  honorable:{name:'Honorable', txt:'keeps its treaties', dipl:.2},
};
const RACE_CULTURE = {
  hearth:['agrarian','mercantile','expansionist','honorable'], moss:['agrarian','pious','artisan','isolationist'],
  ember:['martial','expansionist','artisan'], tide:['seafaring','mercantile','artisan'],
  stone:['honorable','isolationist','artisan','martial'], sky:['scholarly','mercantile','artisan'],
  glim:['scholarly','pious','isolationist'], tusk:['martial','expansionist','agrarian'],
};
const ARTFORMS = ['the epic poem', 'the song', 'the painting', 'the statue', 'the tapestry', 'the play', 'the book', 'the symphony', 'the mural', 'the legend'];
const ART_NAMES = ['#W of #P', 'The Last #W', 'A #A #W', '#P Rising', 'Tears of #P', 'The #A Road', 'When #P Fell', 'Song for #P', 'The #W Child', '#W and #W'];

// ---- kingdom titles ----
const TITLES = [
  // [min settlements, form]
  {t:'Tribe', min:0}, {t:'Chiefdom', min:2}, {t:'Kingdom', min:3}, {t:'Empire', min:7},
];
const MODERN_TITLES = ['Republic', 'Federation', 'Union', 'Commonwealth', 'Dominion', 'Collective'];

// ---- kingdom colours (hand picked, readable on land) ----
const KCOLS = ['#e2453c','#3f7fe0','#f2b230','#8e4ec6','#20a68a','#ee7a2e','#d94a8c','#4bb3e6','#8fbf3a','#b8673a','#5a5fd6','#e8d24a','#3fc6b0','#c93a5c','#7a9ae8','#d98a52','#a85ad6','#62c26a','#e26b6b','#4a8ab0'];
