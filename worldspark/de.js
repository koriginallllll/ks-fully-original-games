'use strict';
// ===== Worldspark auf Deutsch: German names for all the content tables =====
// Only used when the games list is set to DE (kgames.lang = 'de'). Ids and keys stay the same,
// only what the player reads changes. Names that the world makes up (towns, people, gods) stay as they are.
const GER = typeof window !== 'undefined' && !!window.DE;
const tr = (en, de) => GER ? de : en;
const CONCEPT_DE = {sun: 'Sonne', water: 'Wasser', fire: 'Feuer', king: 'König', god: 'Gott', war: 'Krieg', peace: 'Frieden', friend: 'Freund', home: 'Zuhause'};
const TITLE_SETS_DE = {
  hearth: ['Stamm', 'Häuptlingstum', 'Königreich', 'Kaiserreich'], moss: ['Hain', 'Kreis', 'Reich', 'Großreich'], ember: ['Clan', 'Herrschaft', 'Herrschaft', 'Kaiserreich'],
  tide: ['Sippe', 'Schwarm', 'Seekönigreich', 'Seekaiserreich'], stone: ['Feste', 'Festenbund', 'Königreich', 'Unterreich'], sky: ['Schar', 'Horst', 'Himmelsreich', 'Himmelskaiserreich'],
  glim: ['Kristallschar', 'Gitter', 'Gitter', 'Strahlenreich'], tusk: ['Clan', 'Horde', 'Horde', 'Großhorde'],
};
const MODERN_DE = {Republic: 'Republik', Federation: 'Föderation', Union: 'Union', Commonwealth: 'Staatenbund', Dominion: 'Dominion', Collective: 'Kollektiv'};
const SPLIT_DE = {Northern: 'Nord', Southern: 'Süd', Western: 'West', Eastern: 'Ost', Reformed: 'reformiert', New: 'neu', True: 'wahr', Free: 'frei', Pure: 'rein', Living: 'lebendig', Hidden: 'verborgen', Second: 'zweite Linie', Old: 'alt', Last: 'letzte Linie'};
const WAR_WHY_DE = {
  'over the border lands': 'wegen der Grenzländer', 'to take their fields': 'um sich ihre Felder zu holen', 'over a stolen herd': 'wegen einer gestohlenen Herde',
  'after a border skirmish': 'nach einem Grenzgefecht', 'for revenge': 'aus Rache', 'to settle an old score': 'um eine alte Rechnung zu begleichen', 'for glory': 'für den Ruhm',
  'to grow the realm': 'um das Reich zu vergrößern', 'after an insult to the ruler': 'nach einer Beleidigung des Herrschers', 'for their gold': 'wegen ihres Goldes',
  'to defend their ally': 'um den Verbündeten zu verteidigen', 'to crush the rebels': 'um die Rebellen niederzuschlagen', 'because the gods whispered hate': 'weil die Götter Hass flüsterten',
  'by the will of the gods': 'durch den Willen der Götter'
};
// " wegen der Grenzländer" / ", um sich ihre Felder zu holen"
const deWhy = w => { if (!w) return ''; const d = WAR_WHY_DE[w] || w.replace(/^in the name of /, 'im Namen von '); return (/^(um|weil) /.test(d) ? ', ' : ' ') + d };
const deYears = n => n === 1 ? '1 Jahr' : n + ' Jahren';
const deHow = (cause, by) => cause === 'battle' && by ? `wird von ${by.name} erschlagen` : cause === 'old' ? 'stirbt an Altersschwäche' : cause === 'plague' ? 'stirbt an der Seuche'
  : cause === 'hunger' ? 'verhungert' : cause === 'beast' ? 'wird von einem Tier gefressen' : 'stirbt';
// realm names without articles, so they fit in every sentence: "Königreich Velar", "Freies Velar", "Sternen-Republik Velar"
const deKingName = (k, tier, modern) => k.rebel && tier < 2 ? `Freies ${k.base}` : modern ? `${k.era >= 7 ? 'Sternen-' : ''}${MODERN_DE[k.modern] || k.modern} ${k.base}`
  : `${TITLE_SETS_DE[RACES[k.race].id][Math.max(tier, k.tier || 0)]} ${k.base}`;
const ART_WORDS_DE = ['Sonne', 'Mond', 'Fluss', 'Schwert', 'Krone', 'Stern', 'Berg', 'Flamme', 'Meer', 'Wind', 'Turm', 'Rose', 'Schatten', 'Wolf', 'Glocke', 'Ernte', 'Sturm', 'Laterne'];
const ART_WORDS2_DE = ['Asche', 'Morgenrot', 'Eisen', 'Seide', 'Stein', 'Salz'];
const CATS_DE = {life: 'Leben', land: 'Land', sky: 'Natur', fate: 'Schicksal', civ: 'Reiche'};
const POWERS_DE = {
  raise: ['Anheben', 'Schieb den Boden nach oben. Mach Inseln und Hügel.'], lower: ['Absenken', 'Drück den Boden nach unten. Mach Seen und Meere.'],
  meadow: ['Wiese', 'Grünes Gras, das beste Land für Städte.'], trees: ['Wald', 'Lass Bäume wachsen. Holzfäller lieben das.'],
  desert: ['Wüste', 'Heißer Sand. Das Glutvolk mag ihn, sonst niemand.'], snow: ['Schnee', 'Kaltes Land. Glimmer fühlen sich hier zu Hause.'],
  mount: ['Berg', 'Felsige Gipfel. Steinrücken graben hier.'], sea: ['Wasser', 'Flute alles.'],
  rain: ['Regen', 'Löscht Feuer, lässt Felder reifen und Wälder wachsen.'], fire: ['Feuer', 'Brenn alles nieder. Wälder brennen schnell.'],
  bolt: ['Blitz', 'Zack!'], meteor: ['Meteor', 'Ein Felsbrocken aus dem All. Hinterlässt einen Krater.'], quake: ['Erdbeben', 'Schüttelt Gebäude in Stücke.'],
  tornado: ['Tornado', 'Ein Wirbelsturm, der Leute durch die Luft wirft.'], volcano: ['Vulkan', 'Lässt einen Feuerberg wachsen, der Lava regnen lässt.'],
  plague: ['Seuche', 'Eine Krankheit, die von Person zu Person springt. Impfungen helfen.'],
  titan: ['Titan', 'Weck einen Felstitanen. Er zertrampelt Städte, bis eine Armee ihn besiegt.'],
  drake: ['Drache', 'Lass einen Glutdrachen frei. Er brennt Städte von oben nieder, bis Bogenschützen ihn abschießen.'],
  bless: ['Segen', 'Stärker, zäher, schlauer. Goldenes Leuchten.'], curse: ['Fluch', 'Schwächer und langsamer.'], heal: ['Heilen', 'Volle Gesundheit, keine Krankheit.'],
  hero: ['Legende', 'Mach eine Person zur lebenden Legende.'], mad: ['Wahnsinn', 'Eine Person wird wahnsinnig und greift alle an.'],
  immortal: ['Unsterblich', 'Eine Person hört für immer auf zu altern.'], boom: ['Babyboom', 'Eine Stadt bekommt eine Weile lang viele Babys.'],
  bounty: ['Geschenk', 'Schenk einer Stadt Essen, Holz, Stein und Gold.'], inspire: ['Geistesblitz', 'Ein genialer Funke: das Reich lernt auf einmal sehr viel.'],
  gift: ['Nächste Zeit', 'Schieb ein Reich direkt in sein nächstes Zeitalter.'], prophet: ['Prophet', 'Ein Prophet gründet in dieser Stadt einen ganz neuen Glauben.'],
  tongue: ['Neue Sprache', 'Diese Stadt fängt an, eine neue Sprache zu sprechen.'], discord: ['Zwietracht', 'Dieses Reich erklärt seinem nächsten Nachbarn den Krieg.'],
  harmony: ['Eintracht', 'Dieses Reich schließt Frieden mit allen.'], rebel: ['Aufstand', 'Diese Stadt erhebt sich und wird ein eigenes Reich.'],
};

if (GER) {
  BIOMES.forEach((b, i) => b.name = ['Tiefsee', 'Ozean', 'Flachwasser', 'Strand', 'Wiese', 'Wald', 'Dschungel', 'Savanne', 'Wüste', 'Sumpf', 'Nadelwald', 'Tundra', 'Schneefeld', 'Hügel', 'Berg', 'Gipfel', 'Aschland', 'Lava'][i]);
  const RD = {
    hearth: ['Herdvolk', 'Herdling', 'Pausbäckige Allrounder. Siedeln überall, lernen stetig und kommen mit fast allen aus.', 'Anpassungsfähig: kein Land macht sie unglücklich',
      ['Häuptling', 'König', 'König', 'König', 'Monarch', 'Kanzler', 'Präsident', 'Erster Sprecher']],
    moss: ['Moosvolk', 'Moosling', 'Sanfte Pflanzenleute mit Blätterhaar. Leben ewig, sind die besten Bauern und hassen Krieg.', 'Grüner Daumen: Felder bringen doppelt so viel',
      ['Wurzelältester', 'Hainältester', 'Hainältester', 'Hochältester', 'Hochältester', 'Hüter', 'Hüter', 'Ewige Blüte']],
    ember: ['Glutvolk', 'Glutling', 'Echsenvolk mit Feuer im Blut. Lieben Wüsten und Vulkane, geboren für Krieg und Schmiedekunst.', 'Schmiedeblut: Waffen treffen 20% härter',
      ['Feuerkopf', 'Kriegsherr', 'Kriegsherr', 'Flammenfürst', 'Flammenfürst', 'Eisenkonsul', 'Oberste Glut', 'Sonnentyrann']],
    tide: ['Flutvolk', 'Flutling', 'Amphibien mit Schwimmhäuten von den Küsten. Schwimmen von Geburt an, die besten Seefahrer und Händler.', 'Schwimmer: überqueren Wasser ohne Boote',
      ['Flutrufer', 'Flutsprecher', 'Flutsprecher', 'Meeresregent', 'Meeresregent', 'Admiral', 'Großadmiral', 'Ozeangeist']],
    stone: ['Steinrücken', 'Steinrücken', 'Bergvolk mit Panzerrücken. Wachsen langsam, sind kaum zu besiegen und meisterhafte Baumeister.', 'Steinpanzer: nehmen 30% weniger Schaden',
      ['Tiefenältester', 'Bergfürst', 'Bergfürst', 'Unterkönig', 'Unterkönig', 'Eisenverwalter', 'Kernverwalter', 'Urgestein']],
    sky: ['Himmlinge', 'Himmling', 'Gefiederte Denker der hohen Hügel. Schnell, schlau und ein bisschen zerbrechlich.', 'Flinke Flügel: die schnellsten Läufer der Welt',
      ['Nestweiser', 'Himmelsweiser', 'Himmelsweiser', 'Windregent', 'Windregent', 'Luftkanzler', 'Luftkanzler', 'Sternenweiser']],
    glim: ['Glimmer', 'Glimmer', 'Winzige Kristallwesen von den kalten Gipfeln. Schwache Körper, brillante Köpfe, sehr wenige Kinder.', 'Kristallköpfe: forschen am schnellsten',
      ['Prisma', 'Prisma', 'Hohes Prisma', 'Hohes Prisma', 'Lumen', 'Lumen', 'Strahlender', 'Singularität']],
    tusk: ['Hauervolk', 'Hauer', 'Großes Keilervolk mit Hauern. Kriegen schnell Kinder, schlagen sehr hart zu, denken langsam.', 'Große Würfe: Reiche wachsen sehr schnell',
      ['Großer Hauer', 'Kriegshäuptling', 'Kriegshäuptling', 'Hauerkönig', 'Hauerkönig', 'Boss', 'Großboss', 'Eisenboss']],
  };
  for (const R of RACES) { const d = RD[R.id]; if (d) [R.name, R.one, R.desc, R.special, R.ruler] = d }
  const AD = {woolly: ['Wolli', 'Flauschige Grasfresser. Lecker.'], antler: ['Geweihbock', 'Schneller Waldhirsch mit großem Geweih.'],
    prowler: ['Pirscher', 'Graue Rudeljäger. Fressen Wollis, manchmal auch Leute.'], crab: ['Krabbe', 'Strandkrabben. Ein Snack fürs Flutvolk.'],
    titan: ['Felstitan', 'Ein wandelnder Berg mit Magma-Adern. Er stampft Städte platt, bis eine Armee ihn zu Fall bringt.'],
    drake: ['Glutdrache', 'Eine geflügelte Feuerechse. Er kreist über Städten und setzt Dächer in Brand, bis Bogenschützen ihn abschießen.']};
  for (const A of ANIMALS) { const d = AD[A.id]; if (d) [A.name, A.desc] = d }
  [['Steinzeit', 'Stein'], ['Bronzezeit', 'Bronze'], ['Eisenzeit', 'Eisen'], ['Stahlzeit', 'Stahl'], ['Pulverzeit', 'Pulver'], ['Dampfzeit', 'Dampf'], ['Kabelzeit', 'Kabel'], ['Sternenzeit', 'Sterne']]
    .forEach(([n, s], i) => { ERAS[i].name = n; ERAS[i].short = s });
  Object.assign(WEAPONS.club, {name: 'Steinkeule'}); Object.assign(WEAPONS.bsword, {name: 'Bronzeschwert'}); Object.assign(WEAPONS.spear, {name: 'Eisenspeer'});
  Object.assign(WEAPONS.ssword, {name: 'Stahlschwert'}); Object.assign(WEAPONS.bow, {name: 'Kurzbogen'}); Object.assign(WEAPONS.xbow, {name: 'Armbrust'});
  Object.assign(WEAPONS.musket, {name: 'Muskete'}); Object.assign(WEAPONS.rifle, {name: 'Gewehr'}); Object.assign(WEAPONS.arifle, {name: 'Sturmgewehr'}); Object.assign(WEAPONS.laser, {name: 'Lasergewehr'});
  [['Feuer', 'Wärme und gekochtes Essen'], ['Steinwerkzeug', 'besseres Sammeln'], ['Mystik', 'die ersten Propheten können auftauchen'], ['Ackerbau', 'Felder rund um die Dörfer'],
   ['Bronzeguss', 'Bronzeschwerter, Kasernen'], ['Bogenschießen', 'Krieger benutzen Bögen'], ['Schrift', 'Bibliotheken und Gelehrte'], ['Das Rad', 'Händler reisen schneller'],
   ['Eisenschmieden', 'Eisenwaffen, Schmieden'], ['Steinbau', 'Steinmauern und Türme'], ['Segeln', 'Boote: andere Inseln besiedeln'], ['Geld', 'Märkte und echter Handel'],
   ['Stahl', 'Stahlklingen, härtere Rüstung'], ['Philosophie', 'Gelehrte denken schneller'], ['Burgen', 'mächtige Rathäuser'], ['Medizin', 'die Leute leben länger'],
   ['Schießpulver', 'Musketen und Kanonen'], ['Buchdruck', 'Ideen verbreiten sich schnell'], ['Navigation', 'große Schiffe überqueren Ozeane'], ['Astronomie', 'Sternkarten und Sternwarten'],
   ['Dampfkraft', 'Fabriken und Dampfschiffe'], ['Gezogene Läufe', 'Gewehre, die weit treffen'], ['Eisenbahn', 'alle kommen schneller voran'], ['Impfungen', 'Seuchen verlieren ihren Schrecken'],
   ['Elektrizität', 'Licht in jedem Fenster'], ['Motoren', 'gepanzerte Kriegsmaschinen'], ['Fliegen', 'Späher am Himmel'], ['Computer', 'die Forschung explodiert'],
   ['Laser', 'Lasergewehre'], ['Kernfusion', 'Energie ohne Ende'], ['Robotik', 'Roboter-Baumeister'], ['Sternenflug', 'die Arche zu den Sternen']]
    .forEach(([n, t], i) => { TECHS[i][0] = n; TECHS[i][1] = t });
  const TD = {strong: ['Stark', '+30% Schaden'], weak: ['Schwach', '-25% Schaden'], swift: ['Flink', '+25% Tempo'], slow: ['Träge', '-20% Tempo'], wise: ['Weise', '+40% Köpfchen'],
    dim: ['Einfältig', '-30% Köpfchen'], tough: ['Zäh', '+30% Gesundheit'], frail: ['Gebrechlich', '-25% Gesundheit'], brave: ['Mutig', 'flieht nie'], coward: ['Feigling', 'rennt vor Kämpfen weg'],
    pious: ['Fromm', 'wird oft Priester'], greedy: ['Gierig', 'liebt Handel'], kind: ['Gütig', 'Nachbarn mögen das Reich'], cruel: ['Grausam', 'Nachbarn hassen das Reich'],
    lucky: ['Glückspilz', 'weicht jedem 5. Treffer aus'], genius: ['Genie', 'riesiger Forschungsbonus'], ancient: ['Langlebig', 'lebt 35% länger'], fertile: ['Großfamilie', 'mehr Kinder in der Stadt'],
    ambitious: ['Ehrgeizig', 'startet vielleicht einen Aufstand'], charming: ['Charmant', 'toller Diplomat'], bloodthirsty: ['Blutdürstig', 'drängt zum Krieg'], peaceful: ['Friedlich', 'drängt zum Frieden'],
    blessed: ['Gesegnet', 'von den Göttern berührt'], cursed: ['Verflucht', 'die Götter hassen sie'], immortal: ['Unsterblich', 'altert nie'], hero: ['Legende', 'eine lebende Legende'],
    mad: ['Wahnsinnig', 'greift alle an'], prophet: ['Prophet', 'hat einen Glauben gegründet']};
  for (const k in TD) if (TRAITS[k]) [TRAITS[k].name, TRAITS[k].txt] = TD[k];
  const JD = {child: 'Kind', gatherer: 'Sammler', farmer: 'Bauer', woodcutter: 'Holzfäller', miner: 'Bergmann', builder: 'Baumeister', hunter: 'Jäger', fisher: 'Fischer',
    warrior: 'Krieger', priest: 'Priester', scholar: 'Gelehrter', trader: 'Händler', leader: 'Herrscher', settler: 'Siedler', wanderer: 'Wanderer'};
  for (const k in JD) if (JOBS[k]) JOBS[k].name = JD[k];
  const BD = {hall: 'Rathaus', house: 'Haus', temple: 'Tempel', library: 'Bibliothek', barracks: 'Kaserne', forge: 'Schmiede', market: 'Markt', tower: 'Wachturm', dock: 'Hafen', factory: 'Fabrik', wonder: 'Weltwunder'};
  for (const k in BD) if (BUILD[k]) BUILD[k].name = BD[k];
  [['Steinkreis', '+Glaube, die Leute sind glücklicher'], ['Große Zikkurat', '+Wissen'], ['Bronzekoloss', '+Handel'], ['Himmelskathedrale', '+Glaube, heilige Kriege'],
   ['Große Sternwarte', '+Wissen'], ['Eiserner Uhrturm', '+Baugeschwindigkeit'], ['Signalturm', '+Wissen, +Handel'], ['Sternenarche', 'der Weg zu den Sternen']]
    .forEach(([n, d], i) => { WONDERS[i].name = n; WONDERS[i].desc = d });
  const ND = {peace: ['Friedensschwur', 'Gläubige hassen es, Kriege anzufangen'], holywar: ['Heiliger Krieg', 'Krieg gegen andere Glauben'], nature: ['Grüner Bund', 'Wälder wachsen schneller nach'],
    ancestors: ['Ahnenriten', 'Alte werden geehrt, Herrscher leben länger'], harvest: ['Erntesegen', '+20% Essen'], knowledge: ['Wahrheitssucher', '+20% Forschung'],
    sea: ['Meeresbund', '+Handel, liebt Seeleute'], fertility: ['Fruchtbarkeitsriten', '+30% Geburten'], zeal: ['Missionseifer', 'breitet sich doppelt so schnell aus'],
    fasting: ['Fasten', 'isst 20% weniger'], sacrifice: ['Blutopfer', 'Krieger kämpfen härter'], tolerance: ['Offene Arme', 'mag auch andere Glauben']};
  for (const k in ND) if (TENETS[k]) [TENETS[k].name, TENETS[k].txt] = ND[k];
  // faith names: German compounds, so no endings have to change ("Der Sonnenpfad", "Goldener Mond-Orden")
  RELIGION_FORMS.splice(0, RELIGION_FORMS.length, 'Der Weg von #G', 'Kinder von #G', '#S-Glaube', 'Der Bund von #G', '#A #S-Orden', 'Das Licht von #G', 'Der #Spfad', 'Kirche von #G', 'Das Lied von #G', 'Der Schleier von #G');
  Object.assign(SYMBOL_WORDS, {sun: 'Sonnen', moon: 'Mond', tree: 'Baum', flame: 'Flammen', wave: 'Gezeiten', star: 'Sternen', eye: 'Augen', mountain: 'Berg', spiral: 'Spiral', hand: 'Hand'});
  ADJ.splice(0, ADJ.length, 'Silberner', 'Goldener', 'Siebter', 'Verborgener', 'Ewiger', 'Brennender', 'Stiller', 'Endloser', 'Doppelter', 'Erster', 'Letzter', 'Purpurner', 'Bleicher', 'Aufsteigender');
  const CD = {martial: ['Kriegerisch', 'liebt Krieg und große Armeen'], mercantile: ['Händlerisch', 'überall Händler'], scholarly: ['Gelehrt', 'Bücher statt Schwerter'],
    pious: ['Fromm', 'Tempel zuerst'], seafaring: ['Seefahrend', 'Boote und Häfen'], artisan: ['Künstlerisch', 'große Werke und Wunder'], agrarian: ['Bäuerlich', 'Felder und große Familien'],
    expansionist: ['Expansiv', 'gründet viele Städte'], isolationist: ['Abgeschottet', 'bleibt für sich'], honorable: ['Ehrenhaft', 'hält seine Verträge']};
  for (const k in CD) if (CULTURE[k]) [CULTURE[k].name, CULTURE[k].txt] = CD[k];
  ARTFORMS.splice(0, ARTFORMS.length, 'Heldenepos', 'Lied', 'Gemälde', 'Statue', 'Wandteppich', 'Theaterstück', 'Buch', 'Sinfonie', 'Wandbild', 'Sage');
  ART_NAMES.splice(0, ART_NAMES.length, '#W von #P', '#P erwacht', 'Tränen von #P', 'Als #P fiel', 'Lied für #P', '#W und #W', 'Die Straße nach #P', '#W über #P', 'Heimkehr nach #P', '#W im Morgenrot');
  // what the little speech bubbles mean
  const PD = {'hello, friend': 'hallo, Freund', 'glory to the ruler!': 'Ruhm dem Herrscher!', 'our god is great': 'unser Gott ist groß', 'food!': 'Essen!', 'I love home': 'ich liebe mein Zuhause',
    'look, stars': 'schau, Sterne', 'the sun gives life': 'die Sonne schenkt Leben', 'we are strong': 'wir sind stark', 'gold, gold!': 'Gold, Gold!', 'peace, friend': 'Frieden, Freund',
    'my little one': 'mein Kleines', 'what a big tree': 'was für ein großer Baum', 'water is life': 'Wasser ist Leben', 'war!': 'Krieg!', 'death to enemies!': 'Tod den Feinden!',
    'for the ruler!': 'für den Herrscher!', 'glory forever!': 'Ruhm für immer!', 'for our god!': 'für unseren Gott!'};
  for (const p of PHRASES.concat(WAR_PHRASES)) p[1] = PD[p[1]] || p[1];
  // language names: "Velarisch", "Alt-Velarisch"
  Lang.adjective = name => {
    let n = name.replace(/[^A-Za-z']/g, '').replace(/'/g, '');
    if (/[aeiouy]$/i.test(n) && n.length > 3) n = n.slice(0, -1);
    return n.replace(/(isch|sch)?$/i, 'isch');
  };
  const proto = Lang.proto.bind(Lang);
  Lang.proto = (...a) => { const L = proto(...a); L.name = L.name.replace(/^Old /, 'Alt-'); return L };
}
