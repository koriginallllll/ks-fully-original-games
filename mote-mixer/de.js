'use strict';
// =====================================================================
//  Mote Mixer auf Deutsch: names + texts for every material.
//  Only used when the games list is set to DE (kgames.lang = 'de').
//  The English names stay the real ids (reactions use them); the German
//  name goes into d.de and the German text replaces d.desc.
//  One line each: english name | German name | German text
//  (an empty text = made by the rules at the bottom, for the big families)
// =====================================================================
const MATS_DE = `
sand|Sand|Ganz normaler Sand. Häuft sich an, sinkt in Wasser und schmilzt bei großer Hitze zu Glas (Lava schafft das).
wet sand|Nasser Sand|Sand + Wasser. Klebt zusammen, damit kannst du steile Burgen bauen. Trocknet, wenn es heiß wird.
water|Wasser|Fließt, löscht Feuer, gefriert bei 0° und kocht bei 100°. Mit Strom zerfällt es in Wasserstoff + Sauerstoff.
ice|Eis|Gefrorenes Wasser. Schmilzt in warmer Luft, mit Salz noch schneller.
steam|Dampf|Gekochtes Wasser. Steigt auf, kühlt ab und regnet als Wasser wieder runter.
stone|Stein|Feste Steinwand. Explosionen machen Kies daraus, riesige Hitze schmilzt sie zu Lava.
gravel|Kies|Zerbrochener Stein. Schwer und grob.
dirt|Erde|Pflanzen wachsen darin. Würmer und Maulwürfe graben sich durch. Wasser macht Schlamm daraus.
mud|Schlamm|Nasse Erde. Matschig und schlabbrig, trocknet wieder zu Erde.
rich soil|Humus|Dunkle Erde, von Würmern gemacht. Pflanzen wachsen darin doppelt so schnell.
clay|Ton|Klebriger Ton. Bei 900° backen, dann wird Ziegel daraus.
brick|Ziegel|Wand aus gebackenem Ton. Stabil und feuerfest.
brick dust|Ziegelstaub|
wood|Holz|Brennt langsam und hinterlässt Holzkohle. Termiten lieben es.
sawdust|Sägemehl|Leichte Holzkrümel. Schwimmt auf Wasser, brennt schnell.
charcoal|Holzkohle|Brennt ewig und sehr heiß (1150°). Gut zum Metallschmelzen.
coal|Kohle|Schwarzer Stein, der bei 1350° brennt. Heiß genug, um Sand zu Glas zu schmelzen.
ash|Asche|Das bleibt nach einem Feuer übrig. Schwimmt. Asche + Wasser gibt Lauge.
ember|Glut|Glühend heißes Stückchen. Zündet Sachen an und wird zu Asche.
oil|Öl|Schwimmt auf Wasser und brennt. Wasser kann ein Ölfeuer nicht gut löschen.
lava|Lava|Geschmolzener Stein mit 1350°. Verbrennt alles, schmilzt Sand zu Glas. Wasser macht Obsidian daraus.
basalt|Basalt|Lava, die langsam an der Luft abgekühlt ist.
obsidian|Obsidian|Lava, die schnell im Wasser abgekühlt ist. Wie Glas und sehr hart.
obsidian shards|Obsidiansplitter|Scharfe schwarze Glasstückchen.
glass|Glas|Durchsichtig. Säure kann es nicht zerfressen (außer Glassäure).
molten glass|Glasschmelze|Flüssiges heißes Glas. Wirf Metallstaub hinein, dann wird es bunt.
glass shards|Glasscherben|Zerbrochenes Glas.
salt|Salz|Löst sich in Wasser zu Salzwasser auf und schmilzt Eis.
molten salt|Salzschmelze|Salz über 801°.
brine|Salzwasser|Salziges Wasser. Koch es, dann bleibt Salz übrig. Mit Strom gibt es Chlor.
sugar|Zucker|Süße Kristalle. Schmilzt bei 186° zu Karamell. Ameisen sind verrückt danach.
sugar water|Zuckerwasser|Koch es ein, dann bekommst du Sirup.
syrup|Sirup|Dickes, klebriges, süßes Zeug.
caramel|Karamell|Geschmolzener Zucker. Wird beim Abkühlen zu Toffee und brennt schwarz an, wenn du weiter heizt.
toffee|Toffee|Harte Karamellbonbons.
fire|Feuer|Heiß und hungrig. Zündet alles an, was brennt. Wasser, Sand und CO2 löschen es.
smoke|Rauch|Grauer Rauch von Feuern.
black smoke|Schwarzer Rauch|Dicker Rauch von Öl und Gummi.
acid|Säure|Frisst Metall, Stein, Holz, fast alles. Nur nicht Glas, Wachs, Plastik, Gold oder Platin.
acid fumes|Säuredampf|Beißendes Gas von heißer Säure.
gunpowder|Schwarzpulver|Macht Bumm bei Feuer, Hitze oder Strom.
tnt|TNT|Großer Knall. Zündet andere Sprengstoffe in der Nähe mit.
nitro|Nitro|Sehr empfindliche Flüssigkeit. Explodiert schon bei 120°.
snow|Schnee|Flauschig. Schmilzt zu Wasser. Lässt sich zu steilen Haufen türmen.
cement|Zement|Nasser Zement. Wird nach einer Weile zu Beton.
concrete|Beton|Sehr stabile Wand.
wall|Wand|Nichts kann sie zerstören, schmelzen oder durchheizen.
rubber|Gummi|Hält Strom auf. Verbrennt zu dickem schwarzem Rauch.
wax|Wachs|Schmilzt bei 60°. Säurefest.
melted wax|Flüssiges Wachs|Flüssiges Wachs. Schwimmt auf Wasser.
honey|Honig|Die langsamste Flüssigkeit überhaupt. Bienen machen ihn.
crystal honey|Kristallhonig|Gefrorene Honigkristalle.
slime|Schleim|Dehnbarer Glibber (Kleber + Borax).
glue|Kleber|Wird nach einer Weile fest.
dried glue|Trockener Kleber|Harter Kleber.
foam|Schaum|Blubbriger Schaum. Schwimmt oben und platzt langsam.
soap|Seife|Macht Seifenwasser. Fett + Lauge gibt Seife.
soapy water|Seifenwasser|Macht oben Seifenblasen.
bubbles|Seifenblasen|Seifenblasen. Schweben nach oben und platzen.
plastic|Plastik|Schmilzt bei 180°, säurefest, hält Strom auf.
melted plastic|Flüssiges Plastik|Zähes, flüssiges Plastik.
paper|Papier|Brennt superschnell.
cardboard|Pappe|Braunes Kartonzeug. Wird in Wasser matschig.
mush|Pappmatsch|Durchweichter Papiermatsch.
insulator|Isolator|Hitze kommt da überhaupt nicht durch.
hydrogen|Wasserstoff|Das leichteste Gas. Knallt mit Feuer zu Wasser. Leuchtet pink mit Strom.
helium|Helium|Schwebt schnell nach oben. Macht sonst nichts. Leuchtet pfirsichfarben mit Strom.
oxygen|Sauerstoff|Lässt Feuer viel heißer und schneller brennen.
nitrogen|Stickstoff|Der Großteil der Luft. Macht nicht viel.
carbon dioxide|Kohlendioxid|Schweres Gas. Sinkt nach unten und löscht Feuer.
carbon monoxide|Kohlenmonoxid|Unsichtbares Gift. Brennt mit blauer Flamme.
methane|Methan|Sumpfgas. Brennt blau.
propane|Propan|Schweres Brenngas. Sinkt nach unten und geht dann wusch in Flammen auf.
chlorine|Chlor|Schweres grünes Giftgas. Tötet Tierchen und Pflanzen, bleicht Farben.
ammonia|Ammoniak|Stinkendes Gas. Löst sich in Wasser.
ozone|Ozon|Blaues Gas aus Blitzen. Lässt Metall schnell rosten und wird wieder zu Sauerstoff.
fluorine|Fluor|Das reaktivste Zeug überhaupt. Frisst fast alles, sogar Glas.
neon|Neon|Mit Strom leuchtet es orangerot, wie eine Leuchtreklame.
argon|Argon|Schwer und faul. Leuchtet lila mit Strom.
krypton|Krypton|Leuchtet hellweiß mit Strom.
xenon|Xenon|Superschweres Gas. Leuchtet blau mit Strom.
radon|Radon|Schweres, leuchtendes, radioaktives Gas. Zerfällt langsam zu Blei.
sulfur dioxide|Schwefeldioxid|Entsteht, wenn Schwefel brennt. In Wolken macht es sauren Regen.
alcohol vapor|Alkoholdampf|Brennt sofort mit einem blauen Wusch.
poison gas|Giftgas|Lila Wolke. Tödlich für alles, was lebt.
mercury vapor|Quecksilberdampf|Giftig. Leuchtet blauweiß mit Strom.
laughing gas|Lachgas|Lässt Tierchen wie verrückt herumflitzen.
fog|Nebel|Faule, tief hängende Wolke.
gasoline|Benzin|Superflüssiger Treibstoff. Ein Funke und alles geht hoch.
kerosene|Kerosin|Lampenöl. Brennt lange und gleichmäßig.
crude oil|Rohöl|Schwarzes Öl aus dem Boden. Erhitz es, dann trennt es sich in Benzin und Teer.
tar|Teer|Superdick und klebrig. Wird zu Straßenasphalt.
asphalt|Asphalt|Straßenzeug. Wird weich und flüssig, wenn es heiß ist.
alcohol|Alkohol|Klar, brennt mit sanfter blauer Flamme.
acetone|Aceton|Nagellackentferner. Schmilzt Plastik und Schaum, wischt Farbe weg.
liquid nitrogen|Flüssiger Stickstoff|Bei -196° friert er alles ein, was er berührt, und verkocht dann.
liquid oxygen|Flüssiger Sauerstoff|Hellblau. Eiskalt, aber lässt Feuer total durchdrehen.
dry ice|Trockeneis|Gefrorenes CO2. Pustet gruseligen Nebel und wird direkt zu Gas.
sulfuric acid|Schwefelsäure|Starke, ölige Säure. Kipp sie auf Zucker, dann wächst eine schwarze Kohleschlange.
carbon snake|Kohleschlange|Schwarzer Schaumturm, der aus Zucker + Schwefelsäure wächst.
aqua regia|Königswasser|Die einzige Säure, die Gold und Platin auflöst.
glass acid|Glassäure|Flusssäure. Ätzt Glas und Stein. Kann nur in Plastik oder Wachs aufbewahrt werden.
vinegar|Essig|Schwache Säure. Sprudelt mit Natron wie verrückt.
lye|Lauge|Starke Base. Macht aus Säure Salzwasser. Fett + Lauge = Seife.
baking soda|Natron|Schäumt mit jeder Säure auf: Essig, Zitrone, Säure.
washing soda|Waschsoda|Gebackenes Natron.
yeast|Hefe|Winziger lebender Pilz. Frisst Zucker und macht Bläschen. Peroxid + Hefe = Schaumfontäne.
peroxide|Peroxid|Wasserstoffperoxid. Mit Hefe bricht es als riesiger Schaumwurm aus.
foam blast|Schaumfontäne|Elefantenzahnpasta. Wächst wie verrückt.
borax|Borax|Weißes Pulver. Mit Kleber mischen, dann gibt es Schleim.
copper sulfate|Kupfersulfat|Blaue Kristalle. Lös sie auf und koch das Wasser weg, dann wachsen sie wieder.
blue solution|Blaue Lösung|Kupfersulfat in Wasser. Eisen, das hineinfällt, wird zu Kupfer.
sulfur|Schwefel|Gelbes Stinkepulver. Brennt blau, schmilzt rot.
molten sulfur|Schwefelschmelze|Blutroter geschmolzener Schwefel.
saltpeter|Salpeter|Bring ihn mit Holzkohle zusammen, dann gibt es Schwarzpulver.
quicklime|Branntkalk|Gebrannter Kalkstein. Wird mit Wasser superheiß.
slaked lime|Löschkalk|Beruhigter Kalk. Mit Sand und Wasser gibt es Mörtel... wir nennen es Zement.
purple crystals|Lila Kristalle|Kaliumpermanganat. Färbt Wasser lila. Mit Glycerin geht es in Flammen auf.
purple water|Lila Wasser|Sehr lila.
glycerin|Glycerin|Dicke, süße, sirupartige Flüssigkeit.
ammonia water|Salmiakgeist|Putzzeug. Niemals mit Bleiche mischen!
bleach|Bleiche|Wischt die Farbe aus Malfarben und tötet Lebendiges.
ink|Tinte|Dunkelblaue Tinte. Verteilt sich in Wasser.
inky water|Tintenwasser|Wasser mit Tinte drin. Verteilt sich immer weiter.
resin|Harz|Baumglibber. Wird zu Bernstein.
mercury|Quecksilber|Ein Metall, das flüssig ist. So schwer, dass Eisen darauf schwimmt.
frozen mercury|Gefrorenes Quecksilber|Quecksilber unter -39°.
oobleck|Oobleck|Speisestärke + Wasser. Superlangsam und komisch.
cornstarch|Speisestärke|Weißes Pulver. Mit Wasser gibt es Oobleck.
blue fire|Blaues Feuer|Brennendes Gas: eine saubere blaue Flamme.
green fire|Grünes Feuer|Kupfer und Zink brennen grün.
white fire|Weißes Feuer|Blendend weiß. Superheiß (2500°).
lilac fire|Fliederfeuer|Kalium brennt fliederfarben.
crimson fire|Tiefrotes Feuer|Lithium brennt tiefrot.
golden fire|Goldenes Feuer|Natrium brennt hell gelborange.
ghost fire|Geisterfeuer|Seltsame, kalt aussehende türkise Flamme von Leuchtpilzen und Sternenstaub.
cold fire|Kaltes Feuer|Eine Flamme, die einfriert statt verbrennt.
plasma|Plasma|5000°. Schmilzt sogar Wolfram.
thermite|Thermit|Rost + Aluminium. Brennt mit 2600° und schmilzt glatt durch Metall.
napalm|Napalm|Klebriges Gelee-Feuer. Wasser kann es nicht aufhalten.
fuse|Zündschnur|Brennt langsam an sich entlang. Leg eine Linie zu deinem TNT.
dynamite|Dynamit|Anzünden und wegrennen: Es wartet eine Sekunde, dann Bumm.
boom putty|Knallknete|Sicher im Feuer! Nur ein Stromstoß zündet sie.
mega bomb|Megabombe|Der größte Knall. Riesiger Blitz, alles in der Nähe ist weg.
flash powder|Blitzpulver|Riesiger heller Blitz, kleiner Knall.
sparkler|Wunderkerze|Sprüht ewig goldene Funken, wenn sie brennt.
match|Streichholz|Geht schon bei etwas Hitze oder Strom an.
meteor|Meteor|Fällt vom Himmel, kracht in den Boden und hinterlässt einen Meteoriten.
meteorite|Meteorit|Eisen-Nickel-Stein aus dem Weltall.
fire bomb|Feuerbombe|Platzt zu einem Feuerball. Geht beim Aufprall los.
ice bomb|Eisbombe|Platzt zu Schnee und friert alles drumherum ein. Geht beim Aufprall los.
water bomb|Wasserbombe|Ein großer Wasserballon. Geht beim Aufprall los.
acid bomb|Säurebombe|Spritzt überall Säure hin. Geht beim Aufprall los.
seed bomb|Samenbombe|Wirft überall Samen hin. Geht beim Aufprall los.
lava bomb|Lavabombe|Klatscht Lava herum. Geht beim Aufprall los.
glitter bomb|Glitzerbombe|Purer Glitzer. Geht beim Aufprall los.
slime bomb|Schleimbombe|Glibberiger Klatsch. Geht beim Aufprall los.
void bomb|Nichts-Bombe|Löscht ein rundes Loch aus allem. Geht beim Aufprall los.
cluster bomb|Streubombe|Platzt zu brennendem Schwarzpulver, das immer weitergeht. Geht beim Aufprall los.
red firework|Rote Rakete|
gold firework|Goldene Rakete|
green firework|Grüne Rakete|
blue firework|Blaue Rakete|
purple firework|Lila Rakete|
pink firework|Pinke Rakete|
white firework|Weiße Rakete|
rainbow firework|Regenbogenrakete|
red smoke|Roter Rauch|
orange smoke|Oranger Rauch|
yellow smoke|Gelber Rauch|
green smoke|Grüner Rauch|
blue smoke|Blauer Rauch|
purple smoke|Lila Rauch|
smoke bomb|Rauchbombe|Pustet Regenbogenrauch aus, wenn sie brennt.
cloud|Wolke|Einfach eine flauschige Wolke.
rain cloud|Regenwolke|Regnet.
snow cloud|Schneewolke|Schneit.
storm cloud|Gewitterwolke|Starker Regen und Blitzeinschläge.
hail cloud|Hagelwolke|Lässt Eiskugeln fallen.
acid cloud|Säurewolke|Regnet Säure. Entsteht, wenn Schwefelrauch auf eine Wolke trifft.
acid rain|Saurer Regen|Frisst langsam Stein und Metall.
hail|Hagel|Hüpfende Eiskugeln.
lightning|Blitz|Schlägt mit 3200° ein. Schmilzt Sand zu Glas, setzt Drähte unter Strom, macht Feuer.
frost|Raureif|Kriecht in hübschen Kristallen über kalte Sachen.
rainbow mist|Regenbogennebel|Schimmert in allen Farben.
battery|Batterie|Schickt Strom in jedes Metall, das sie berührt.
spark|Funke|Ein kleiner Stromstoß. Zündet Zündschnüre, setzt Drähte unter Strom.
lamp|Lampe|Leuchtet warm gelb mit Strom.
red led|Rote LED|
orange led|Orange LED|
yellow led|Gelbe LED|
green led|Grüne LED|
cyan led|Cyan-LED|
blue led|Blaue LED|
purple led|Lila LED|
white led|Weiße LED|
chill plate|Kühlplatte|Wird mit Strom eiskalt.
solar panel|Solarzelle|Macht Strom, wenn Licht darauf scheint (Feuer, Lava, Lampen).
heat sensor|Hitzesensor|Schickt Strom los, wenn etwas Heißes (60°+) ihn berührt.
tesla coil|Teslaspule|Wirft mit Strom Blitze um sich.
fan|Ventilator|Bläst mit Strom Gas und leichtes Zeug nach oben.
electromagnet|Elektromagnet|Zieht mit Strom Eisenspäne, schwarzen Sand und anderes magnetisches Zeug an.
speaker|Lautsprecher|Piept mit Strom. Weiter oben = höherer Ton. Mach Lieder!
heater|Heizung|Immer heiß (450°).
cooler|Kühler|Immer kalt (-60°).
grinder|Mahlwerk|Zerkleinert, was es berührt: Stein zu Kies, Obst zu Saft, Weizen zu Mehl, Bohnen zu Kaffee.
clone|Kloner|Kopiert das Erste, was ihn berührt, für immer.
void|Nichts|Löscht alles, was es berührt.
drain|Abfluss|Schluckt nur Flüssigkeiten und Gase.
spring|Quelle|Wasser ohne Ende.
volcano vent|Vulkanschlot|Lava ohne Ende.
black hole|Schwarzes Loch|Saugt alles in der Nähe ein und quetscht es zu nichts.
white hole|Weißes Loch|Spuckt zufälliges Zeug aus.
magnet|Magnet|Zieht Eisenspäne, schwarzen Sand, Nickel- und Kobaltstaub an.
up sand|Steigsand|Fällt nach OBEN.
virus|Virus|Steckt alles an, was es berührt. Heilmittel macht es wieder normal.
cure|Heilmittel|Verwandelt Virus wieder in das, was es vorher war.
gloop|Glibber|Grauer Glibber. Verwandelt langsam alles in noch mehr Glibber. Verbrenn ihn!
nil dust|Nullstaub|Anti-Zeug. Alles, was es berührt, verschwindet mit einem Blitz.
midas dust|Midasstaub|Verwandelt, was es berührt, in Gold.
stone dust|Steinstaub|Verwandelt Pflanzen, Holz und Tierchen in Stein.
stardust|Sternenstaub|Schwebende, leuchtende Glitzerfunken.
rainbow sand|Regenbogensand|Sand, der durch alle Farben wechselt.
ghost goo|Geisterglibber|Sinkt einfach durch Wände (aber nicht durch die unzerstörbare Wand).
bouncy balls|Flummis|Boing boing boing.
life crystal|Lebenskristall|Lässt Pflanzen in der Nähe superschnell wachsen.
frost crystal|Frostkristall|Atmet eiskaltes Feuer aus.
neverthaw ice|Ewiges Eis|Zaubereis, das nie schmilzt und jedes Wasser einfriert, das es berührt.
mini sun|Minisonne|Ein winziger Stern. 3000°, für immer.
glow goo|Leuchtglibber|Leuchtet im Dunkeln.
chaos dust|Chaosstaub|Verwandelt Sachen in irgendwas Zufälliges. Wer weiß, was.
iron|Eisen|Starkes graues Metall. Rostet in Wasser (in Salzwasser schnell). Magnete lieben seine Späne.
molten iron|Flüssiges Eisen|
iron filings|Eisenspäne|
copper|Kupfer|Der beste Draht, den es gibt. Brennt grün. Wird in Essig oder saurem Regen grün (Grünspan).
molten copper|Flüssiges Kupfer|
copper dust|Kupferstaub|
tin|Zinn|Schmilzt schon in einem normalen Feuer (232°). Mit flüssigem Kupfer mischen, dann gibt es Bronze.
molten tin|Flüssiges Zinn|
zinc|Zink|Schmilzt bei 420°. Sein Staub brennt blaugrün. Kupfer + Zink = Messing.
molten zinc|Flüssiges Zink|
zinc dust|Zinkstaub|
lead|Blei|Superschwer und weich. Schmilzt leicht. Giftig für Fische.
molten lead|Flüssiges Blei|
lead dust|Bleistaub|
aluminium|Aluminium|Leichtes Metall. Sein Staub + Rost gibt Thermit. Gallium lässt es zerbröseln.
molten aluminium|Flüssiges Aluminium|
aluminium dust|Aluminiumstaub|
gold|Gold|Rostet nie. Nur Königswasser kann es auflösen. Mit Silber schmelzen, dann gibt es Elektrum.
molten gold|Flüssiges Gold|
gold dust|Goldstaub|
silver|Silber|Glänzt und leitet Strom am besten. Schwefel macht es schwarz (Silberanlauf).
molten silver|Flüssiges Silber|
silver dust|Silberstaub|
nickel|Nickel|Magnetisch. Mit Chrom mischen, dann gibt es Nichrom-Heizdraht.
molten nickel|Flüssiges Nickel|
nickel dust|Nickelstaub|
titanium|Titan|Leicht, superhart, säurefest. Sein Staub brennt blendend weiß.
molten titanium|Flüssiges Titan|
titanium dust|Titanstaub|
tungsten|Wolfram|Das Metall mit dem höchsten Schmelzpunkt (3422°). Nur Plasma oder eine Minisonne schmelzen es.
molten tungsten|Flüssiges Wolfram|
magnesium|Magnesium|Brennt blendend weiß mit 2500°, und Wasser kann es nicht löschen.
molten magnesium|Flüssiges Magnesium|
magnesium dust|Magnesiumstaub|
platinum|Platin|Metall für reiche Leute. Säurefest. Bringt Wasserstoff schon durch Berühren zum Brennen.
molten platinum|Flüssiges Platin|
platinum dust|Platinstaub|
bismuth|Bismut|Metall, das in Regenbogenfarben schimmert. Schmilzt schon bei 271°.
molten bismuth|Flüssiges Bismut|
chromium|Chrom|Glänzt wie ein Spiegel. Macht Stahl rostfrei.
molten chromium|Flüssiges Chrom|
chromium dust|Chromstaub|
cobalt|Kobalt|Magnetisch. Sein Staub färbt Glasschmelze tiefblau.
molten cobalt|Flüssiges Kobalt|
cobalt dust|Kobaltstaub|
gallium|Gallium|Schmilzt bei 30°, ein warmer Tag reicht schon! Frisst sich in Aluminium.
molten gallium|Flüssiges Gallium|
sodium|Natrium|Weiches Metall, das auf Wasser schwimmt UND darin explodiert. Brennt gelb.
molten sodium|Flüssiges Natrium|
potassium|Kalium|In Wasser noch wilder als Natrium. Brennt fliederfarben.
molten potassium|Flüssiges Kalium|
lithium|Lithium|Das leichteste Metall, schwimmt sogar auf Öl. Sprudelt in Wasser, brennt tiefrot.
molten lithium|Flüssiges Lithium|
calcium|Calcium|Daraus sind Knochen gemacht. Blubbert sanft in Wasser.
molten calcium|Flüssiges Calcium|
rust|Rost|Bröseliges oranges Eisen. Bring es mit Aluminiumstaub zusammen, dann gibt es Thermit.
verdigris|Grünspan|Die grüne Kruste auf altem Kupfer.
tarnish|Silberanlauf|Schwarzes Zeug, das Schwefel auf Silber hinterlässt.
steel|Stahl|Eisen + Kohle, zusammengeschmolzen. Rostet viel langsamer als Eisen.
molten steel|Flüssiger Stahl|Eisen + Kohle, geschmolzen.
stainless steel|Edelstahl|Stahl + Chrom. Rostet nie und steckt die meiste Säure weg.
molten stainless steel|Flüssiger Edelstahl|Stahl + Chrom, geschmolzen.
bronze|Bronze|Kupfer + Zinn. Das Metall der Bronzezeit.
molten bronze|Flüssige Bronze|Kupfer + Zinn, geschmolzen.
brass|Messing|Kupfer + Zink. Goldfarben, daraus macht man Trompeten.
molten brass|Flüssiges Messing|Kupfer + Zink, geschmolzen.
solder|Lötzinn|Zinn + Blei. Schmilzt schon bei 185°.
molten solder|Flüssiges Lötzinn|Zinn + Blei, geschmolzen.
electrum|Elektrum|Gold + Silber. Die ersten Münzen waren daraus.
molten electrum|Flüssiges Elektrum|Gold + Silber, geschmolzen.
rose gold|Roségold|Gold + Kupfer. Rosa Gold.
molten rose gold|Flüssiges Roségold|Gold + Kupfer, geschmolzen.
nichrome|Nichrom|Nickel + Chrom. Glüht rot mit Strom: ein Heizdraht.
molten nichrome|Flüssiges Nichrom|Nickel + Chrom, geschmolzen.
galinstan|Galinstan|Gallium + Zinn. Ein Metall, das bei Zimmertemperatur flüssig bleibt.
amalgam|Amalgam|Quecksilber, das Gold oder Silber geschluckt hat. Erhitz es, dann verdampft das Quecksilber.
granite|Granit|Gesprenkelter rosa-grauer Stein. Sehr hart.
marble|Marmor|Weißer Stein mit Adern. Säure bringt ihn zum Sprudeln.
limestone|Kalkstein|Bei 825° backen, dann gibt es Branntkalk. Sprudelt in Säure.
sandstone|Sandstein|Zusammengepresster Sand. Wasser macht ihn langsam wieder zu Sand.
shale|Ölschiefer|Geschichteter Stein mit Öl drin. Erhitz ihn, dann sickert Öl heraus.
slate|Schiefer|Dunkler Stein in flachen Schichten, für Dächer.
chalk|Kreide|Weicher weißer Stein. Sprudelt in Essig.
pumice|Bimsstein|Stein voller Luftbläschen. Seine Kiesel schwimmen!
flint|Feuerstein|Harter, glasiger Stein.
soapstone|Speckstein|Weicher Stein, der Hitze aufsaugt und lange warm bleibt.
rock salt|Steinsalz|Rosa Salzstein. Wasser löst ihn langsam zu Salzwasser auf.
granite gravel|Granitkies|
marble chips|Marmorsplitt|
chalk dust|Kreidestaub|Quietschiger weißer Staub.
pumice stones|Bimskiesel|Schwimmende Steine.
red sand|Roter Sand|Wüstensand voller Eisen.
black sand|Schwarzer Sand|Vulkansand. Magnete ziehen ihn an.
white sand|Weißer Sand|Reiner Quarzsand. Gibt das klarste Glas.
pink sand|Rosa Sand|Sand aus zerriebenen Korallen. Sprudelt in Säure.
green sand|Grüner Sand|Olivinsand von Vulkanstränden.
moon dust|Mondstaub|Schwebt superlangsam herunter, wie auf dem Mond.
silt|Schlick|Ultrafeiner Flussstaub. Fließt fast wie Wasser.
quicksand|Treibsand|Sand + Wasser, der Sachen ganz langsam verschluckt.
diamond|Diamant|Das Härteste, was es gibt. Aber er brennt bei 900°!
diamond dust|Diamantstaub|Zermahlener Diamant.
ruby|Rubin|Tiefroter Edelstein.
sapphire|Saphir|Tiefblauer Edelstein.
emerald|Smaragd|Grüner Edelstein.
amethyst|Amethyst|Lila Quarz. Erhitz ihn auf 450°, dann wird er zu Citrin (echt wahr!).
citrine|Citrin|Goldener Quarz.
topaz|Topas|Himmelblauer Edelstein.
opal|Opal|Schimmert in Regenbogenfarben.
jade|Jade|Glatter grüner Stein.
garnet|Granat|Dunkelroter Edelstein.
aquamarine|Aquamarin|Meerfarbener Edelstein.
peridot|Peridot|Hellgrüner Edelstein aus Vulkanen.
onyx|Onyx|Glänzender schwarzer Stein.
lapis|Lapislazuli|Blauer Stein mit Goldflecken. Zermahlen und mit Öl mischen, dann gibt es blaue Farbe.
lapis dust|Lapisstaub|Zermahlener Lapislazuli.
turquoise|Türkis|Himmelblaugrüner Stein.
moonstone|Mondstein|Leuchtet sanft wie Mondlicht.
rose quartz|Rosenquarz|Zartrosa Kristall.
quartz|Quarz|Klarer Kristall.
amber|Bernstein|Baumharz, das in sehr langer Zeit hart geworden ist.
cobalt glass|Kobaltglas|
molten cobalt glass|Flüssiges Kobaltglas|
teal glass|Türkisglas|
molten teal glass|Flüssiges Türkisglas|
ruby glass|Rubinglas|
molten ruby glass|Flüssiges Rubinglas|
bottle glass|Flaschenglas|
molten bottle glass|Flüssiges Flaschenglas|
amber glass|Bernsteinglas|
molten amber glass|Flüssiges Bernsteinglas|
violet glass|Violettglas|
molten violet glass|Flüssiges Violettglas|
emerald glass|Smaragdglas|
molten emerald glass|Flüssiges Smaragdglas|
stem|Stängel|Grüner Pflanzenstängel.
leaves|Blätter|Baumblätter. Trocknen bei Hitze aus.
dry leaves|Trockene Blätter|Knusprige Herbstblätter. Federleicht und brennen schnell.
grass|Gras|Breitet sich von selbst über Erde aus.
hay|Heu|Trockenes Gras. Brennt sehr gut.
moss|Moos|Kriecht langsam über nassen Stein und Ziegel.
algae|Algen|Grüner Glibber, der im Wasser wächst. Fische fressen ihn.
vine|Ranke|Klettert Wände hoch und hängt von der Decke.
melon vine|Melonenranke|Kriecht über den Boden und lässt Melonen oder Kürbisse wachsen.
pine wood|Kiefernholz|
birch wood|Birkenholz|
palm trunk|Palmenstamm|
cherry wood|Kirschholz|
bamboo|Bambus|
corn stalk|Maisstängel|
mushroom stem|Pilzstiel|
cactus|Kaktus|Stachelig, voller Wasser, wächst nur auf Sand.
pine needles|Kiefernnadeln|
birch leaves|Birkenblätter|
maple leaves|Ahornblätter|
palm fronds|Palmwedel|
blossom|Blüten|Rosa Blüten. Die Blütenblätter wehen im Wind davon.
kelp|Seetang|
lily pad|Seerosenblatt|
wheat|Weizen|Goldener Weizen. Mahl ihn zu Mehl.
bush leaves|Buschblätter|
petals|Blütenblätter|Herumschwebende Blütenblätter.
rose|Rose|
tulip|Tulpe|
daisy|Gänseblümchen|
bluebell|Glockenblume|
violet|Veilchen|
marigold|Ringelblume|
lavender|Lavendel|
sunflower|Sonnenblume|
water lily|Seerose|
cactus flower|Kaktusblüte|
mushroom cap|Pilzhut|Roter Pilz mit Punkten. Pustet Sporen aus.
glowshroom|Leuchtpilz|Leuchtender blauer Pilz.
pollen|Pollen|Gelber Blütenstaub, der herumschwebt.
spores|Sporen|Pilzstaub. Landet auf Holz oder Erde und lässt neue Pilze wachsen.
glow spores|Leuchtsporen|Leuchtende Sporen. Daraus wachsen Leuchtpilze.
acorn|Eichel|
pine cone|Kiefernzapfen|
birch seed|Birkensamen|
maple seed|Ahornsamen|
cherry pit|Kirschkern|
apple seed|Apfelkern|
orange seed|Orangenkern|
lemon seed|Zitronenkern|
banana sprout|Bananenspross|
strawberry seeds|Erdbeersamen|
blueberry seeds|Blaubeersamen|
tomato seeds|Tomatensamen|
pineapple top|Ananasschopf|
grape seeds|Traubenkerne|
watermelon seeds|Melonenkerne|
pumpkin seeds|Kürbiskerne|
corn seed|Maiskorn|
wheat seed|Weizenkorn|
sunflower seed|Sonnenblumenkern|
carrot seed|Karottensamen|
seed potato|Saatkartoffel|
cactus seed|Kaktussamen|
bamboo shoot|Bambussprosse|
kelp seed|Seetangsamen|
lily seed|Seerosensamen|
mushroom spores|Pilzsporen|
glowshroom spores|Leuchtpilzsporen|
flower seeds|Blumensamen|
grass seed|Grassamen|
ant|Ameise|Gräbt Tunnel und liebt alles, was süß ist.
termite|Termite|Frisst sich durch Holz und hinterlässt Sägemehl.
worm|Wurm|Schlängelt sich durch Erde und macht Humus.
fish|Fisch|Schwimmt im Wasser. Frisst Algen, Seetang und Käfer. Kann keine Luft atmen.
bee|Biene|Besucht Blumen und macht Honig und Honigwaben.
firefly|Glühwürmchen|Blinkt im Dunkeln.
butterfly|Schmetterling|Flattert zu Blumen.
moth|Motte|Fliegt direkt in alles, was leuchtet. Sogar in Feuer. Hoppla.
bird|Vogel|Frisst Samen und Käfer und lässt Samen fallen, so breiten sich Pflanzen aus.
frog|Frosch|Hüpft herum, schwimmt, schnappt Käfer und legt Froschlaich ins Wasser.
tadpole|Kaulquappe|Babyfrosch. Bekommt nach einer Weile Beine.
snail|Schnecke|Langsam. Hinterlässt eine Schleimspur und knabbert Blätter.
spider|Spinne|Spinnt Netze, in denen fliegende Käfer hängen bleiben.
crab|Krabbe|Krabbelt über den Sand, ist auch unter Wasser glücklich.
jellyfish|Qualle|Treibt herum und leuchtet. Sticht Fische.
mole|Maulwurf|Gräbt schnell und frisst Würmer.
caterpillar|Raupe|Frisst Blätter, bis sie satt ist, dann macht sie einen Kokon.
fly|Fliege|Summt um vergammeltes Zeug herum.
mouse|Maus|Schleicht herum und frisst Käse, Brot und Samen.
ladybug|Marienkäfer|Rot mit schwarzen Punkten. Läuft auf Pflanzen herum.
remains|Überreste|Das bleibt von einem Tierchen übrig. Vergammelt nach einer Weile.
bones|Knochen|Knochen. Aus Calcium gemacht.
rot|Moder|Altes vergammeltes Zeug. Fliegen lieben es, Würmer machen Humus daraus.
frogspawn|Froschlaich|Froscheier. Daraus schlüpfen Kaulquappen.
cocoon|Kokon|Drin ist eine Raupe, die zum Schmetterling wird.
web|Spinnennetz|Klebriges Netz. Fliegende Käfer bleiben darin hängen.
honeycomb|Honigwabe|Wachszellen voller Honig. Schmilz sie, dann gibt es Honig + Wachs.
snail slime|Schneckenschleim|Glänzende Schleimspur.
feather|Feder|Schwebt sooooo langsam herunter.
apple|Apfel|
apple juice|Apfelsaft|
apple ice pop|Apfeleis|
apple sauce|Apfelmus|
orange|Orange|
orange juice|Orangensaft|
orange ice pop|Orangeneis|
marmalade|Orangenmarmelade|
lemon|Zitrone|
lemon juice|Zitronensaft|
lemon sorbet|Zitronensorbet|
lemon curd|Zitronencreme|
cherry|Kirsche|
cherry juice|Kirschsaft|
cherry ice pop|Kirscheis|
cherry jam|Kirschmarmelade|
banana|Banane|
banana smoothie|Bananen-Smoothie|
banana ice cream|Bananeneis|
banana bread|Bananenbrot|
strawberry|Erdbeere|
strawberry juice|Erdbeersaft|
strawberry ice pop|Erdbeereis|
strawberry jam|Erdbeermarmelade|
blueberry|Blaubeere|
blueberry juice|Blaubeersaft|
blueberry ice pop|Blaubeereis|
blueberry jam|Blaubeermarmelade|
grape|Traube|
grape juice|Traubensaft|
grape slushie|Trauben-Slush|
grape jelly|Traubengelee|
watermelon|Wassermelone|
watermelon juice|Melonensaft|
watermelon slushie|Melonen-Slush|
watermelon syrup|Melonensirup|
pineapple|Ananas|
pineapple juice|Ananassaft|
pineapple ice pop|Ananaseis|
pineapple jam|Ananasmarmelade|
tomato|Tomate|
tomato juice|Tomatensaft|
tomato ice|Tomateneis|
ketchup|Ketchup|
coconut|Kokosnuss|
coconut water|Kokoswasser|
coconut ice|Kokoseis|
coconut cream|Kokoscreme|
lemonade|Limonade|Zitronensaft + Zucker. Ein Klassiker.
milkshake|Milchshake|Erdbeere + Milch.
pumpkin|Kürbis|Großes oranges Gemüse. Back ihn im Ofen.
pumpkin mash|Kürbisbrei|Zerquetschter Kürbis.
roast pumpkin|Ofenkürbis|Schön geröstet.
pumpkin soup|Kürbissuppe|Warme Suppe.
corn cob|Maiskolben|Erhitz ihn, dann poppt er zu Popcorn!
carrot|Karotte|Wächst nach unten in die Erde.
carrot juice|Karottensaft|Orange und gesund.
carrot soup|Karottensuppe|In Wasser gekochte Karotten.
potato|Kartoffel|Wächst unter der Erde. Wirf sie in heißes Öl, dann gibt es Pommes!
fries|Pommes|Kartoffel + heißes Öl (150°+).
mashed potato|Kartoffelbrei|Zermatschte Kartoffel.
baked potato|Ofenkartoffel|In der Hitze gebacken.
flour|Mehl|Gemahlener Weizen. Mit Wasser gibt es Teig, mit Milch Rührteig.
dough|Teig|Bei 180° backen, dann gibt es Brot. Hefe lässt ihn aufgehen.
bread|Brot|Bei 260° toasten.
toast|Toast|Knusprig. Heiz weiter, dann wird Holzkohle daraus.
batter|Rührteig|Backen, dann gibt es Kuchen.
cake|Kuchen|Fluffiger Kuchen.
cookie dough|Keksteig|Backen, dann gibt es Kekse.
cookie|Keks|Schokokeks.
egg|Ei|Halt es eine Weile warm (30-45°), dann schlüpft ein Vogel. Heißer, und es gibt ein Spiegelei.
egg yolk|Eigelb|Rohes Ei. Brat es. Mit Öl mischen, dann gibt es Mayo.
fried egg|Spiegelei|Sonnenseite oben.
mayo|Mayo|Ei + Öl, zusammen aufgeschlagen.
rice|Reis|Wirf ihn in kochendes Wasser, dann wird er gar.
cooked rice|Gekochter Reis|Lockerer Reis.
pasta|Nudeln|Trockene Nudeln. Koch sie.
cooked pasta|Gekochte Nudeln|Weiche Nudeln.
popcorn kernel|Popcornmais|Poppt bei 180° zu Popcorn. Plopp plopp plopp.
popcorn|Popcorn|Lockeres, gepopptes Popcorn.
butter|Butter|Schmilzt bei 35°.
melted butter|Flüssige Butter|Flüssige Butter.
cheese|Käse|Käse mit Löchern. Mäuse lieben ihn. Schmilzt bei 60°.
melted cheese|Geschmolzener Käse|Zieht lange Fäden.
chocolate|Schokolade|Schmilzt bei 34°.
melted chocolate|Flüssige Schokolade|Flüssige Schokolade.
cocoa powder|Kakaopulver|In Milch rühren, dann gibt es Kakao.
milk|Milch|Zitrone oder Essig lassen sie zu Käse gerinnen.
frozen milk|Gefrorene Milch|Milcheis.
chocolate milk|Kakao|Einfrieren, dann gibt es Eiscreme.
ice cream|Eiscreme|Schmilzt bei 3° zu einer Pfütze.
melted ice cream|Geschmolzenes Eis|Traurige Pfütze.
marshmallow|Marshmallow|Über dem Feuer rösten. Nicht zu lange!
toasted marshmallow|Gerösteter Marshmallow|Perfekt.
coffee beans|Kaffeebohnen|Erst mahlen, dann heißes Wasser dazu.
ground coffee|Kaffeepulver|Heißes Wasser (80°+) dazu, dann gibt es Kaffee.
coffee|Kaffee|Getränk für Erwachsene.
tea leaves|Teeblätter|Heißes Wasser (80°+) dazu, dann gibt es Tee.
tea|Tee|Eine schöne Tasse Tee.
chili|Chili|So scharf, dass es alles drumherum aufwärmt.
mustard|Senf|Gelb und würzig.
meat|Fleisch|Bei 70° braten. Lass es liegen, dann vergammelt es.
cooked meat|Gebratenes Fleisch|Lecker.
fat|Fett|Schmilzt zu Öl. Fett + Lauge = Seife.
cooked fish|Gebratener Fisch|Fisch, dem es zu warm wurde.
cooked crab|Gekochte Krabbe|Knallrote Krabbe.
jelly powder|Wackelpuddingpulver|In heißes Wasser (70°+) rühren, abkühlen lassen, dann gibt es Wackelpudding.
runny jelly|Flüssiger Wackelpudding|Unter 20° abkühlen, dann wird er fest.
jelly|Wackelpudding|Wackel wackel.
sprinkles|Streusel|Bunte Zuckerstückchen.
gummy bears|Gummibärchen|Schmelzen zu Sirup.
mint candy|Minzbonbon|Wirf eins in Cola und geh in Deckung!
olive oil|Olivenöl|Speiseöl. Frittiert Kartoffeln, wenn es heiß ist.
cola|Cola|
lemon soda|Zitronenlimo|
orange soda|Orangenlimo|
sparkling water|Sprudelwasser|
slushie|Slush-Eis|Gefrorene Limo.
geyser foam|Geysirschaum|Minzbonbon + Limo, Ausbruch!
red paint|Rote Farbe|
orange paint|Orange Farbe|
yellow paint|Gelbe Farbe|
lime paint|Hellgrüne Farbe|
green paint|Grüne Farbe|
teal paint|Türkise Farbe|
blue paint|Blaue Farbe|
purple paint|Lila Farbe|
pink paint|Pinke Farbe|
brown paint|Braune Farbe|
white paint|Weiße Farbe|
grey paint|Graue Farbe|
black paint|Schwarze Farbe|
cherry sand|Kirschsand|
tangerine sand|Mandarinensand|
lemon sand|Zitronensand|
lime sand|Limettensand|
mint sand|Minzsand|
ocean sand|Ozeansand|
grape sand|Traubensand|
bubblegum sand|Kaugummisand|
gold glitter|Goldglitzer|
silver glitter|Silberglitzer|
pink glitter|Pinker Glitzer|
blue glitter|Blauer Glitzer|
green glitter|Grüner Glitzer|
purple glitter|Lila Glitzer|
`;

// plants the seeds grow into
const PLANTS_DE = {oak: 'Eiche', pine: 'Kiefer', birch: 'Birke', maple: 'Ahorn', 'cherry tree': 'Kirschbaum', 'apple tree': 'Apfelbaum', 'orange tree': 'Orangenbaum',
  'lemon tree': 'Zitronenbaum', 'banana plant': 'Bananenstaude', strawberry: 'Erdbeere', blueberry: 'Blaubeere', tomato: 'Tomate', pineapple: 'Ananas', 'grape vine': 'Weinrebe',
  watermelon: 'Wassermelone', pumpkin: 'Kürbis', corn: 'Mais', wheat: 'Weizen', sunflower: 'Sonnenblume', carrot: 'Karotte', potato: 'Kartoffel', cactus: 'Kaktus',
  bamboo: 'Bambus', kelp: 'Seetang', lily: 'Seerose', mushroom: 'Pilz', glowshroom: 'Leuchtpilz', flowers: 'Blumen', grass: 'Gras'};
const WHERE_DE = {'dirt or soil': 'Auf Erde oder Humus pflanzen', sand: 'Auf Sand pflanzen', 'the bottom of water': 'Auf den Grund von Wasser pflanzen',
  'water (it floats)': 'Aufs Wasser setzen (es schwimmt)', 'wood or damp dirt': 'Auf Holz oder feuchte Erde setzen'};
const FLAME_DE = {golden: 'goldener', green: 'grüner', white: 'weißer', blue: 'blauer', lilac: 'fliederfarbener', crimson: 'tiefroter'};
const COLOR_DE = {red: 'rot', orange: 'orange', yellow: 'gelb', green: 'grün', cyan: 'cyan', blue: 'blau', purple: 'lila', white: 'weiß'};
const SHAPE_DE = {ball: 'Kugel', willow: 'Trauerweide', ring: 'Ring', heart: 'Herz', crackle: 'Knisterregen', rainbow: 'Regenbogen'};
const SAME_DE = {
  'Coloured sand for sand art. Layer it up!': 'Bunter Sand für Sandbilder. Schicht ihn auf!',
  'Sparkly. Gets everywhere.': 'Glitzert. Ist danach überall.',
  'Coloured smoke.': 'Bunter Rauch.',
  'Fizzy! Add a mint candy for a geyser.': 'Sprudelt! Wirf ein Minzbonbon rein, dann gibt es einen Geysir.'
};

if (window.DE) {
  const DN = {};
  for (const line of MATS_DE.split('\n')) { const p = line.split('|'); if (p.length >= 2) DN[p[0]] = [p[1], p.slice(2).join('|')] }
  const nm = n => DN[n] ? DN[n][0] : n;
  const rule = (d) => { // German text for the big families, from the English one
    const e = d.desc || '';
    let r;
    if (SAME_DE[e]) return SAME_DE[e];
    if ((r = e.match(/^(.+) melted \(above (-?\d+)°\)\.$/))) return nm(r[1].toLowerCase()) + ', geschmolzen (über ' + r[2] + '°).';
    if ((r = e.match(/^Crushed ([a-z ]+)\.( Burns with a (\w+) flame\.)?( Magnetic\.)?$/))) return nm(r[1]) + ', zerkleinert.' + (r[3] ? ' Brennt mit ' + (FLAME_DE[r[3]] || r[3]) + ' Flamme.' : '') + (r[4] ? ' Magnetisch.' : '');
    if ((r = e.match(/^Glass coloured with (\w+)\. Real glassmakers do this\.$/))) return 'Glas, gefärbt mit ' + nm(r[1]) + '. So machen es echte Glasmacher.';
    if ((r = e.match(/^Hot runny ([a-z ]+)\.$/))) return 'Heißes, flüssiges ' + nm(r[1]) + '.';
    if ((r = e.match(/^An? ([a-z ]+)\. Bees love it\.$/))) return nm(r[1]) + '. Bienen lieben diese Blume.';
    if ((r = e.match(/^Plant it on (.+?) to grow (?:an? )?([a-z ]+)\.$/))) return (WHERE_DE[r[1]] || r[1]) + '. Daraus wächst: ' + (PLANTS_DE[r[2]] || nm(r[2])) + '.';
    if ((r = e.match(/^Grows on plants \(see Plants\)\. Put it in the grinder or blow it up for ([a-z ]+)\.( Plant it on sand for a palm tree\.)?$/)))
      return 'Wächst an Pflanzen (siehe Pflanzen). Ab ins Mahlwerk oder sprengen, dann gibt es ' + nm(r[1]) + '.' + (r[2] ? ' Auf Sand gepflanzt wächst daraus eine Palme.' : '');
    if ((r = e.match(/^Freeze it for ([a-z ]+), boil it down for ([a-z ]+)\.$/))) return 'Einfrieren gibt ' + nm(r[1]) + ', einkochen gibt ' + nm(r[2]) + '.';
    if ((r = e.match(/^Frozen ([a-z ]+)\.$/)) && DN[r[1]]) return nm(r[1]) + ', gefroren.';
    if ((r = e.match(/^Boiled-down ([a-z ]+)\.$/)) && DN[r[1]]) return nm(r[1]) + ', eingekocht.';
    if ((r = e.match(/^\w+ paint\. Mixes with other paint like real paint\.$/))) return nm(d.name) + '. Mischt sich mit anderen Farben wie echte Farbe.';
    if ((r = e.match(/^Lights up (\w+) when powered\.$/))) return 'Leuchtet ' + (COLOR_DE[r[1]] || r[1]) + ' mit Strom.';
    if ((r = e.match(/^Light it \(or zap it\) and it shoots up and bursts: (\w+) shape\.$/))) return 'Anzünden (oder Strom drauf), dann schießt sie hoch und platzt als ' + (SHAPE_DE[r[1]] || r[1]) + '.';
    if (e.toLowerCase() === d.name + '.') return nm(d.name) + '.';
    return '';
  };
  for (const d of MAT) {
    const t = DN[d.name];
    d.de = t ? t[0] : d.name;
    const txt = (t && t[1]) || rule(d);
    if (txt) d.desc = txt;
    else if (location.search.includes('debug')) console.warn('no German text for', d.name);
  }
}
