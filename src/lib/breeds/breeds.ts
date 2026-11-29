// The sheep breeds guide: plain data, no DB (only sightings are stored, by slug).
// Photos are public/breeds/<slug>.jpg from Wikimedia Commons, credits also in public/photos/CREDITS.md.
// `spot` and `facts` were written from each breed's Wikipedia article (en, or nl/de/fr where that was fuller);
// a spot field the article doesn't describe is left out rather than guessed.

export type BreedUse = "wool" | "meat" | "milk" | "dual" | "heath" | "wild";

/** How to recognise it, per feature; any may be missing. */
export type BreedSpot = { face?: string; fleece?: string; horns?: string; size?: string; tail?: string };

export const SPOT_LABELS: [keyof BreedSpot, string][] = [
  ["face", "Face"],
  ["fleece", "Fleece"],
  ["horns", "Horns"],
  ["size", "Size"],
  ["tail", "Tail"],
];

export type Breed = {
  slug: string;
  name: string;
  origin: string;
  use: BreedUse;
  spot: BreedSpot;
  /** Fun facts, one sentence each. */
  facts: string[];
  credit: { author: string; license: string; url: string };
};

export const USE_LABELS: Record<BreedUse, string> = {
  wool: "Wool",
  meat: "Meat",
  milk: "Milk",
  dual: "Wool & meat",
  heath: "Heath grazing",
  wild: "Wild & feral",
};

// A slug is stored on every sighting: never rename one, or its sightings drop out of the guide.
export const BREEDS: Breed[] = [
  {
    slug: "texel", name: "Texel", origin: "Netherlands", use: "meat",
    spot: { face: "Clean white face and legs, no wool on either", fleece: "White wool, 8–15 cm staple, used for knitting yarn", horns: "None", size: "Large and very muscular; rams ~95 kg, ewes ~75 kg, about 70 cm tall" },
    facts: ["Named after Texel, the largest of the Wadden Islands off the Dutch north coast.","About 70% of all meat sheep in the Netherlands are Texels.","A British Texel ram lamb sold at auction in 2020 for almost £368,000."],
    credit: { author: "rs-foto", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Texelschafe_2003_(cropped).jpg" },
  },
  {
    slug: "beltex", name: "Beltex", origin: "Belgium", use: "meat",
    spot: { face: "Short, thick head, usually white but can be black, blue, brown or spotted", fleece: "White, dense wool of medium length", size: "Compact and very muscular; rams ~90 kg and 60 cm, ewes ~70 kg and 50 cm", tail: "Set low and held well up" },
    facts: ["Its name blends Belgian and Texel: it is the Belgian branch of the Texel family.","Its double-muscled backside is so big the body looks angled from shoulder to rump.","In the UK, only animals born in Belgium or of Belgian descent can join its flock book."],
    credit: { author: "Marc Dejardin", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:B%C3%A9lier_beltex.jpg" },
  },
  {
    slug: "vlaams-schaap", name: "Flemish sheep", origin: "Belgium", use: "milk",
    spot: { face: "All-white head; nose and hooves ideally pink, though black ones occur", fleece: "White wool all over", size: "Large, tall and long-legged" },
    facts: ["It was first bred for wool, the raw material for the Flemish cloth industry.","Older ewes average more than two lambs and can raise triplets without trouble.","Crossed with the Texel, it helped create the Swifter breed."],
    credit: { author: "Stevenja", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:VlaamsSchaap-ooi_met_4-ling.JPG" },
  },
  {
    slug: "kempisch-heideschaap", name: "Kempen heath sheep", origin: "Belgium / Netherlands", use: "heath",
    spot: { fleece: "Better wool than other Dutch heath sheep, thanks to Merino blood" },
    facts: ["Already recognised as a breed of its own around 1800.","Napoleon and later King William I brought Spanish Merinos to the Kempen to improve its wool.","Before artificial fertiliser, its dung was what kept the poor Kempen fields fertile."],
    credit: { author: "Louis-Philippe Arnhem", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Veldkrekelbiotoop_DSCN6038.JPG" },
  },
  {
    slug: "drents-heideschaap", name: "Drenthe heath sheep", origin: "Netherlands", use: "heath",
    spot: { face: "Straight nose, dull short hair on head and legs", fleece: "Coarse, fairly straight long wool in many colours, but never black-and-white pied", horns: "Horned; the newer type has smaller horns", size: "Slender and lightly built", tail: "Long woolly tail that can reach past the hocks" },
    facts: ["Said to be the oldest sheep breed in Western Europe, in Drenthe since about 4000 BC.","Designer Claudy Jongstra used its wool for Star Wars: Episode I – The Phantom Menace.","Its meat is listed on Slow Food's Ark of Taste."],
    credit: { author: "Eadepoeltegroen at Dutch Wikipedia", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Drents_Heideschaap.jpg" },
  },
  {
    slug: "veluws-heideschaap", name: "Veluwe heath sheep", origin: "Netherlands", use: "heath",
    spot: { face: "White, often with small brown or black specks on the head and legs", fleece: "White, fairly coarse, stringy long wool; now and then an all-black one", size: "Large for a heath sheep; ewes 60–70 kg, rams 70–80 kg" },
    facts: ["Its lambs were once sold at the big sheep markets of Paris and London.","Nine Dutch flocks still head onto the heath every day with a shepherd and dogs.","Calm and very tame, unlike the sometimes panicky Drenthe heath sheep."],
    credit: { author: "Jar0d", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Heideschaap_lamb.jpg" },
  },
  {
    slug: "schoonebeker", name: "Schoonebeker", origin: "Netherlands", use: "heath",
    spot: { face: "Long, narrow head held high, with a strongly curved Roman nose", fleece: "Long, hairy, voluminous fleece, in more colours and markings than the mostly white Veluwe sheep", horns: "None", size: "Large, tall and fine-legged; the biggest Dutch heath sheep", tail: "Long woolly tail reaching at least to the hocks" },
    facts: ["Named after Schoonebeek in Drenthe, where the breed was kept.","Its legs are described as fine but hard and dry, like a roe deer's.","Smaller fox-coloured ones from around Ommen were nicknamed 'Ommertjes'."],
    credit: { author: "Eadepoeltegroen at Dutch Wikipedia", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Schoonebekers.JPG" },
  },
  {
    slug: "mergelland", name: "Mergelland sheep", origin: "Netherlands", use: "heath",
    spot: { face: "Long, narrow wedge-shaped head, Roman nose, black nose, patchy brown or black markings", fleece: "White, long, light and loose wool that parts along the spine", horns: "None in either sex", size: "Large and long; ewes ~67 cm, rams ~72 cm at the withers", tail: "Long, fully woolly tail reaching the hock or beyond" },
    facts: ["From the Mergelland, the hilly corner around Maastricht, Aachen and Liège.","Ewes sometimes give birth standing up, like their wild relatives.","Lambs are born with a spot on the neck and tail tip that fades as they grow."],
    credit: { author: "Phernambucq", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Mergellandschaap.jpg" },
  },
  {
    slug: "zwartbles", name: "Zwartbles", origin: "Netherlands", use: "dual",
    spot: { face: "Dark face with a white blaze", fleece: "Dense black to brown fleece with sun-bleached tips, silvering with age; 2–4 white socks", horns: "None in either sex", size: "Fairly large; ewes ~85 kg, rams ~100 kg", tail: "White tail tip, traditionally left undocked" },
    facts: ["In Friesland it was kept for milk alongside herds of dairy cows.","By the mid-1970s it was listed as critically rare in the Netherlands.","Show sheep get their brown tips trimmed off to reveal a tight black fleece."],
    credit: { author: "Earthernware", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Zwartbles_Ewe.jpg" },
  },
  {
    slug: "east-friesian", name: "East Friesian", origin: "Germany", use: "milk",
    spot: { face: "Pink nose, no wool on the head or legs, pale hooves", fleece: "White wool, 12–16 cm staple; a dark brown variety also exists", horns: "None", tail: "Thin, wool-free \"rat tail\"" },
    facts: ["Among the highest-yielding dairy sheep; some ewes are said to reach 900 litres.","Traditionally kept by households in small numbers, it does poorly in big, dense flocks.","It only reached North America in the 1990s, yet became the top breed for sheep milk there."],
    credit: { author: "EwigLernender at German Wikipedia", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Ostfriesische_milchschafe.jpg" },
  },
  {
    slug: "bleu-du-maine", name: "Bleu du Maine", origin: "France", use: "meat",
    spot: { face: "Broad, slightly Roman-nosed blue face, from almost black to reddish; no wool on face or legs", fleece: "White wool, 8–10 cm staple", size: "Large; rams 110–120 kg, ewes 80–90 kg" },
    facts: ["Its trademark blue face comes from Wensleydale blood added in the late 1800s.","It partly descends from the Choletais, an extinct sheep named after the town of Cholet.","In France it is now reported as endangered, with just under 11,000 animals in 2015."],
    credit: { author: "Trizek", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Mouton_bleu_du_Maine,_%C3%89comus%C3%A9e_du_pays_de_Rennes,_France_(adjusted).jpg" },
  },
  {
    slug: "rouge-de-l-ouest", name: "Rouge de l'Ouest", origin: "France", use: "meat",
    spot: { face: "Pinkish face and legs", fleece: "Medium-length wool, 4–5 cm staple", horns: "None", size: "Well-muscled; weights not given" },
    facts: ["Its name means \"Red of the West\", after its home region and pinkish face.","It was once a dairy sheep whose milk went into Camembert cheese.","Also called Tête rouge du Maine, it is related to the Bleu du Maine despite looking different."],
    credit: { author: "Saruman", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Rouge_de_l%27Ouest.JPG" },
  },
  {
    slug: "charollais", name: "Charollais", origin: "France", use: "meat",
    spot: { face: "Pinkish-brown head, usually wool-free with some fine pale hair; small muzzle", fleece: "Dense, medium-grade wool on the body only; legs brown and bare", horns: "None in either sex", size: "Medium to large, long-backed; rams ~135 kg, ewes ~90 kg" },
    facts: ["It comes from the same corner of France as the famous Charolais cattle.","Its small head makes lambing easy, so it is a favourite sire for UK meat lambs.","Rams can still be working at seven years old, and some live to ten."],
    credit: { author: "Saruman", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Mouton_Charollais.JPG" },
  },
  {
    slug: "ile-de-france", name: "Île-de-France", origin: "France", use: "dual",
    spot: { face: "Medium-length head, broad nose, ears covered in fine hair; wool reaches the eyes", fleece: "White, fine, soft wool from the eyes down to just above the knees", horns: "None", size: "Large; rams 110–150 kg, ewes 70–90 kg" },
    facts: ["Bred in the 1800s at the Alfort vet school near Paris from Merino ewes and English Dishley rams.","It was first called the Dishley Merino and only got the name Île-de-France in 1922.","Now found in 32 countries, it is one of the top meat breeds worldwide."],
    credit: { author: "Thomon", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Mouton_%C3%AEle-de-France.jpg" },
  },
  {
    slug: "vendeen", name: "Vendéen", origin: "France", use: "meat",
    spot: { face: "Dark brown or grey hair on the face and legs", fleece: "Fine wool of medium length", horns: "Usually none; rams occasionally have small horns", size: "Very muscular; weights not given" },
    facts: ["Created in the early 1800s by crossing local Vendée ewes with English Southdown rams.","It is known for having large litters of lambs.","Farmers use its rams as terminal sires to breed lambs for meat."],
    credit: { author: "Eponimm", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Mouton_vendeen02_SDA2011.JPG" },
  },
  {
    slug: "lacaune", name: "Lacaune", origin: "France", use: "milk",
    spot: { face: "Long head, slightly rounded snout, floppy ears sloping down; head often bare", fleece: "Usually white with little wool; legs and sometimes the belly bare", horns: "None", size: "70–100 kg, with small hooves for rocky hillsides" },
    facts: ["Its milk is the only milk used to make Roquefort cheese.","Careful breeding quadrupled its milk yield between the late 1960s and late 1990s.","Its lambs are usually the first to reach the market each year."],
    credit: { author: "Deviers.fabien", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Brebis_lacaune.jpg" },
  },
  {
    slug: "ouessant", name: "Ouessant", origin: "France", use: "wool",
    spot: { fleece: "Solid black, white or brown (moorit)", horns: "Rams have two fairly large horns; ewes none", size: "Tiny; rams ~49 cm, ewes ~45 cm at the shoulder", tail: "Naturally short" },
    facts: ["Reputed to be the smallest naturally occurring sheep breed in the world.","It lived only on its home island until the early 1900s, and none remain there now.","Paris uses a small flock to graze public land in the city."],
    credit: { author: "Xocolatl", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Landwirtschaftliches_Hauptfest_Ouessant-Schaf.jpg" },
  },
  {
    slug: "merino", name: "Merino", origin: "Spain", use: "wool",
    spot: { fleece: "Very fine, soft wool, usually under 24 microns, 6.5–10 cm staple", horns: "Rams have long spiral horns close to the head; ewes usually none; the Poll Merino has none", size: "Smaller than meat breeds; weights not given" },
    facts: ["Spain kept it as a monopoly for centuries: smuggling one out could cost you your life.","A Merino ram sold for a world-record A$450,000 in Adelaide in 1988.","Its wool never stops growing, so it must be shorn at least once a year."],
    credit: { author: "CSIRO", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:CSIRO_ScienceImage_217_A_Stud_Ram.jpg" },
  },
  {
    slug: "rambouillet", name: "Rambouillet", origin: "France", use: "wool",
    spot: { face: "Fine, curved head with several folds above the nose; short, level ears", fleece: "Abundant white, fine, springy wool over all but the head and leg tips; up to 8 kg on rams", horns: "Rams have large spiral horns, triangular in section; ewes none", size: "Stocky; rams 70–75 cm and 70–90 kg, ewes 60–65 cm and 45–60 kg" },
    facts: ["Louis XVI got the first flock from Spain in 1786 through a secret clause in a treaty.","Only one flock exists, at the Bergerie nationale de Rambouillet, with no outside blood since 1786.","Its rams improved wool flocks worldwide, from Australia to Latin America and Eastern Europe."],
    credit: { author: "Jiel", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Jielbeaumadier_belier_merinos_bn_rambouillet_2011_(cropped).jpeg" },
  },
  {
    slug: "valais-blacknose", name: "Valais Blacknose", origin: "Switzerland", use: "dual",
    spot: { face: "Black nose, as its name says", fleece: "Coarse wool, 10 cm or longer", horns: "Both sexes, helical or spiral", tail: "Ewes may have black spots on the tail; rams may not" },
    facts: ["It has been documented in the Swiss mountains as far back as the 1400s.","Its German name, Walliser Schwarznasenschaf, was not used before 1884.","It is made for the stony mountain pastures of Valais and the Bernese Oberland."],
    credit: { author: "David Gerke", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Schwarznasenschaf_(cropped).jpg" },
  },
  {
    slug: "racka", name: "Racka", origin: "Hungary", use: "dual",
    spot: { face: "Head and legs often covered in brown wool", fleece: "Long, coarse, crimped wool, cream to off-white or black to dark brown; black tips fade reddish in the sun", horns: "Both sexes; long, straight spirals up to 61 cm, rising at about 45°", size: "Ewes ~40 kg, rams ~60 kg; rams ~72 cm tall" },
    facts: ["Its corkscrew horns are unlike those of any other domestic sheep.","Once Hungary's most common sheep, it is now down to about 2,500 animals.","It is easily spooked by loud noises and machinery, so it can be hard to catch."],
    credit: { author: "Tragopan", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Zackelschafe_Tiergarten_Bernburg_06-03-2008.jpg" },
  },
  {
    slug: "romanov", name: "Romanov", origin: "Russia", use: "dual",
    spot: { fleece: "Double coat of grey wool and black guard hair; lambs are born pure black and turn grey", size: "Rams 55–80 kg, ewes 40–50 kg", tail: "Short (a Northern European short-tailed breed)" },
    facts: ["Named after the town of Romanov in Russia's Upper Volga region.","Ewes lamb in litters: quadruplets, quintuplets and even sextuplets.","Canada bought 14 ewes and 4 rams in 1980 and kept them in quarantine for five years."],
    credit: { author: "Josef Šlejtr", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Beranlinierohan.jpg" },
  },
  {
    slug: "karakul", name: "Karakul", origin: "Central Asia", use: "dual",
    spot: { fleece: "Often double-coated: coarse guard hair over an undercoat; newborn lambs have tight, curly black coils", tail: "Fat tail that stores reserves for lean times" },
    facts: ["Named after Qorakoʻl, a city in Uzbekistan's Bukhara Region.","Archaeological evidence hints Karakuls have been raised in Central Asia since 1400 BC.","German colonists brought them to Namibia, where they are still kept in large numbers."],
    credit: { author: "Jean from Shelbyville, KY", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Karakul_sheep_in_Akron_Zoo.jpg" },
  },
  {
    slug: "awassi", name: "Awassi", origin: "Middle East", use: "milk",
    spot: { face: "Usually brown, but can be white, grey, black or spotted; convex profile, drooping ears", fleece: "Usually white with brown head and legs; now and then all brown or black", horns: "Rams normally horned, ewes more often hornless", size: "Moderate; ewes ~68 kg, rams ~70 kg", tail: "Fat tail" },
    facts: ["The most widely spread dairy sheep from outside Europe, going by names like Arab, Baladi and Shami.","Its name likely comes from Al-ʿAwās, a Bedouin tribe of northern Syria.","Rams get less fertile in the summer heat but bounce back quickly once autumn cools down."],
    credit: { author: "Томасина", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Awassi_sheep_Bulgaria_01.jpg" },
  },
  {
    slug: "gotland", name: "Gotland", origin: "Sweden", use: "wool",
    spot: { face: "Black head without wool, sometimes white marks on top or around the nose; alert medium ears that stand outwards", fleece: "Long, lustrous, curly and soft; any grey from silver to almost black", horns: "None", size: "Medium, fine-boned", tail: "Short, with a hair-covered tip" },
    facts: ["Named after the Swedish island of Gotland, where the horned Gute sheep they came from still live.","Bred in the 1920s–30s by crossing island Gute sheep with Karakuls and Romanovs.","Hand-spinners in the US prize the fleece, while in Europe the pelts are most wanted."],
    credit: { author: "Jens Bonderup Kjeldsen", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Ramlamb_no._114367-00009_(Official_Danish_animal_register).jpg" },
  },
  {
    slug: "finnsheep", name: "Finnsheep", origin: "Finland", use: "dual",
    spot: { fleece: "Wool at the fine end of medium", size: "Not a large sheep", tail: "Short tail (Northern European short-tailed group)" },
    facts: ["Twins and triplets are common, and litters of up to seven healthy lambs have been born.","Ewes often breed out of season, and some lamb twice in one year.","The University of Manitoba first brought Finnsheep to North America in 1966."],
    credit: { author: "Tiia Monto", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Sheep_in_Jyv%C3%A4skyl%C3%A4_2.jpg" },
  },
  {
    slug: "icelandic", name: "Icelandic", origin: "Iceland", use: "dual",
    spot: { face: "Face and legs free of wool", fleece: "Double coat: long outer tog over soft inner þel; white, tan, black or moorit brown in many patterns", horns: "Both sexes horned or hornless; most horned ones have two, some four", size: "Medium, short-legged and broad; ewes 68–73 kg, rams 91–100 kg", tail: "Short tail (Northern European short-tailed group)" },
    facts: ["In 1978 Iceland had about four sheep for every person living there.","A six-horned ram lamb has been documented, though two or four horns is usual.","Leadersheep, bred to guide the flock through bad weather, became their own breed in 2017."],
    credit: { author: "Diego Delso", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Oveja_islandesa,_Gr%C3%A1br%C3%B3k,_Vesturland,_Islandia,_2014-08-15,_DD_097_(cropped).JPG" },
  },
  {
    slug: "spaelsau", name: "Spælsau", origin: "Norway", use: "wool",
    spot: { fleece: "Two layers: long, glossy, wavy outer wool over a warm undercoat", horns: "Old coastal type: rams and most ewes had big horns; inland type mostly hornless", size: "Small and light-built; old-type ewes ~63 kg, rams ~90 kg", tail: "Short tail, called spæl, which gives the breed its name" },
    facts: ["Viking sails were made from this type of wool.","Its long outer wool was spun into the yarn of old Norwegian tapestries.","In 1912 the Norwegian state bought up the last old flocks to save the breed."],
    credit: { author: "Thomas Mues from Berlin, Germany", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Norway_sheep_portrait.jpg" },
  },
  {
    slug: "shetland", name: "Shetland", origin: "Scotland", use: "wool",
    spot: { face: "Some wool on face and nose; small, erect ears", fleece: "Very fine, soft wool in many colours and patterns, mostly white, moorit or black", horns: "Rams usually horned, ewes usually hornless", size: "One of the smallest British breeds; rams 41–57 kg, ewes 34–45 kg", tail: "Short, fluke-shaped, broad at the base and hairy at the tip" },
    facts: ["Thomas Jefferson kept a four-horned Shetland ram outside the White House, which he called an abominable animal.","Shetland lace shawls are so fine they can pass through a wedding ring.","Native Shetland Wool was the first non-food product in the UK to get protected origin status."],
    credit: { author: "Jean", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Shetland_sheep_moorit.jpg" },
  },
  {
    slug: "soay", name: "Soay", origin: "Scotland", use: "wild",
    spot: { face: "Sometimes white marks on the face or a white patch under the chin", fleece: "Very fine, mostly brown or tan with a white belly and rump; sheds by itself", horns: "Rams horned or scurred; ewes hornless, scurred or horned", size: "Much smaller than modern sheep", tail: "Short tail" },
    facts: ["Very agile: when scared they take refuge among sea cliffs.","They lack the flocking instinct, so a sheepdog just scatters them.","Scientists have followed the wild flock on Hirta every year since 1985."],
    credit: { author: "Tomek Augustyn from Glasgow, UK", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Soay_ewe.jpg" },
  },
  {
    slug: "boreray", name: "Boreray", origin: "Scotland", use: "wild",
    spot: { face: "Wool-free face and legs, patched black and white", fleece: "Rough, grey or creamy white, sometimes darker; moults by itself", horns: "Both sexes, one pair; big spiral horns on mature rams", size: "Among the smallest sheep; ewes ~28 kg, 55 cm tall", tail: "Naturally short, no docking needed" },
    facts: ["Left behind when St Kilda's people were evacuated in 1930, they went wild on the island of Boreray.","Rams' big spiral horns are used to make shepherd's crooks.","They are among the last survivors of the old Scottish Dunface sheep."],
    credit: { author: "Gibbja", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Boreray_Ram.jpg" },
  },
  {
    slug: "north-ronaldsay", name: "North Ronaldsay", origin: "Scotland", use: "wild",
    spot: { face: "Dished (inward-sloping) head", fleece: "Double coat in white, grey, brown, red or black", horns: "Rams all horned, ridged and spiralled; only ~20% of ewes", size: "Very small; rams ~30 kg, ewes up to ~25 kg, ~41 cm tall", tail: "Naturally short" },
    facts: ["They live almost entirely on seaweed, a diet shared only with the Galápagos marine iguana.","A 19 km stone wall around the whole island keeps them on the beach.","They graze at low tide and chew the cud at high tide, so the sea never strands them."],
    credit: { author: "Ian Caldwell", license: "CC BY 2.5", url: "https://commons.wikimedia.org/wiki/File:North_ron_sheep.jpg" },
  },
  {
    slug: "hebridean", name: "Hebridean", origin: "Scotland", use: "wool",
    spot: { face: "No wool on the face or legs", fleece: "Black, fairly coarse; fades brown in the sun and greys with age", horns: "Both sexes, often two or more pairs", size: "Small; ewes ~40 kg, rams 50–60 kg", tail: "Short and triangular" },
    facts: ["Once called St Kilda sheep, kept as decoration in the parks of 19th-century aristocrats.","Great at scrub control because they love browsing bushes.","Four of the original 19th-century park flocks still survive, including at Tatton Park."],
    credit: { author: "David Wright", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Flock_of_Hebridean_Sheep.jpg" },
  },
  {
    slug: "castlemilk-moorit", name: "Castlemilk Moorit", origin: "Scotland", use: "wool",
    spot: { fleece: "Light tan to reddish brown (moorit); usually moulted or plucked, not shorn", horns: "Both sexes", tail: "Short and triangular" },
    facts: ["Created in the 1900s just to decorate Sir John Buchanan Jardine's parkland.","Every Castlemilk Moorit descends from one flock of ten ewes and two rams.","It is a mix of Manx Loaghtan, Shetland, Soay and Wiltshire Horn."],
    credit: { author: "sheepishly", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Borris_the_ram_shorn.jpg" },
  },
  {
    slug: "scottish-blackface", name: "Scottish Blackface", origin: "Scotland", use: "dual",
    spot: { face: "Black face and legs, sometimes with white marks", fleece: "Very coarse, long wool", horns: "Always, both sexes", size: "Ewes ~50 kg (up to 65 kg on lowland), rams ~80 kg" },
    facts: ["Despite the name, the breed began south of the border, in England.","The most common sheep in the UK, with 1.5–1.7 million ewes in the early 2000s.","Its coarse wool goes into mattresses, carpets and tweed."],
    credit: { author: "Iain and Sarah from London, UK", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Sheep_on_the_isle_of_Lewis.jpg" },
  },
  {
    slug: "cheviot", name: "Cheviot", origin: "Scotland / England", use: "dual",
    spot: { face: "White face without wool, black nose and mouth", fleece: "Dense, long white wool", horns: "Usually none; rams can grow them", size: "Rams 72–90 kg, ewes 55–72 kg" },
    facts: ["Named after the windswept Cheviot Hills on the English–Scottish border.","Already praised as extra hardy back in 1372.","With no wool on its face, it never suffers from wool blindness."],
    credit: { author: "Donald Macleod from Stornoway, Scotland", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Cheviot_ewe_and_triplets.jpg" },
  },
  {
    slug: "border-leicester", name: "Border Leicester", origin: "Scotland / England", use: "meat",
    spot: { face: "Roman nose, black nose, big upright ears, short white hair on the head", fleece: "Long, white, lustrous crimped wool", horns: "None", size: "Large; rams ~116 kg, ewes ~85 kg" },
    facts: ["Its rival early types were nicknamed the Bluecaps and the Redlegs; the Redlegs won.","Most Australian meat lambs come from Border Leicester × Merino mothers.","Usually shorn twice a year, and spinners love the wool's crimp and shine."],
    credit: { author: "Xabier Cid", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:LeicesterFronteiriza.jpg" },
  },
  {
    slug: "manx-loaghtan", name: "Manx Loaghtan", origin: "Isle of Man", use: "dual",
    spot: { face: "Dark brown face and legs without wool", fleece: "Moorit, fawn to dark reddish brown; soft and greasy with lanolin", horns: "Both sexes, usually four, sometimes two or six", size: "Small; ewes ~40 kg, rams ~60 kg", tail: "Short" },
    facts: ["Loaghtan comes from Manx words meaning mouse-brown.","By the 1950s only 43 were left.","Grazing Loaghtans help choughs thrive by exposing insects for the birds."],
    credit: { author: "Chris Bramhall at English Wikipedia", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Manx_loaghtan.jpg" },
  },
  {
    slug: "jacob", name: "Jacob", origin: "England", use: "wool",
    spot: { face: "Badger face: dark cheeks and muzzle with a white blaze", fleece: "Piebald, about 60% white with black or lilac patches", horns: "Both sexes, usually four, two to six", size: "Medium to large; ewes 60–65 kg, rams 80–100 kg", tail: "Long and woolly" },
    facts: ["Named after Jacob in Genesis, who bred the speckled and spotted sheep.","Family legend says they came ashore from a wrecked Spanish Armada ship in 1588.","Tay–Sachs found in Jacob lambs led to a gene therapy given to two babies in 2022."],
    credit: { author: "David Merrett from Daventry, England", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Jacob_Ram_at_Royal_Show.jpg" },
  },
  {
    slug: "herdwick", name: "Herdwick", origin: "England", use: "wool",
    spot: { fleece: "Coarse grey wool; lambs are born black and lighten to brown, then grey", horns: "Rams horned, ewes none", size: "Small (the little grey Herdwick)" },
    facts: ["Herdwicks have survived three days under snow by eating their own wool.","Beatrix Potter bred them and left 15 farms to the National Trust to keep grazing them.","Herdwick lamb was served at Queen Elizabeth II's 1953 coronation banquet."],
    credit: { author: "hollidaypics", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Herdwick_ewe1.jpg" },
  },
  {
    slug: "swaledale", name: "Swaledale", origin: "England", use: "dual",
    spot: { face: "Black face with bright white around the nose and eyes", fleece: "Thick, very coarse, white or off-white", horns: "Both sexes, curled; rams' much larger", size: "Medium build" },
    facts: ["One prize ram sold at auction for £101,000.","Its breed society began with farmers within seven miles of the Tan Hill Inn.","It is an official symbol of the Yorkshire Dales."],
    credit: { author: "Vaelta at en.wikipedia", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Swaledale_mother_and_lamb.jpg" },
  },
  {
    slug: "rough-fell", name: "Rough Fell", origin: "England", use: "dual",
    spot: { face: "Black face with a broad white patch", fleece: "Thick white fleece that keeps it outside in any weather", horns: "Both sexes", size: "One of the largest mountain breeds; ewes ~70 kg, rams ~90 kg" },
    facts: ["Once called the Kendal or Middleton Rough Fell after the fells around Kendal.","Nearly every one lives within 30 miles of Kendal.","Its wool is used to make carpets and mattresses."],
    credit: { author: "Rough_Fell_ram.jpg: andy carter from England derivative work: Coycan (talk)", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Rough_Fell.jpg" },
  },
  {
    slug: "lonk", name: "Lonk", origin: "England", use: "dual",
    spot: { face: "Black or mottled face without wool; mottled black-and-white legs", fleece: "White, less coarse than most moorland breeds, almost no kemp", horns: "Both sexes", size: "Medium, larger than most upland breeds" },
    facts: ["One Lonk herd has records going back to 1740.","Its name may come from an old word for proud and bold, or simply from lanky.","Also known as the Improved Haslingden, after its home town."],
    credit: { author: "Jane Cooper Orkney", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Lonk_ram,_ewe_and_lamb.jpg" },
  },
  {
    slug: "suffolk", name: "Suffolk", origin: "England", use: "meat",
    spot: { face: "Black face without wool", fleece: "White wool", horns: "None", size: "Large; black legs free of wool" },
    facts: ["Created around Bury St Edmunds by crossing Norfolk Horn ewes with Southdown rams.","It's among the most numerous sheep breeds in the world.","First known as Blackfaces or Southdown-Norfolks before the name Suffolk stuck."],
    credit: { author: "J gareth p at English Wikipedia", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:7_month_old_Suffolk_Ram_Lamb.JPG" },
  },
  {
    slug: "southdown", name: "Southdown", origin: "England", use: "meat",
    spot: { face: "Woolly white face (it was once bare and dusky grey)", fleece: "White, short and fine; staple 5–6 cm", horns: "None (polled)", size: "Small, the UK's smallest breed; ewes ~60 cm and 59–68 kg, rams ~67 cm and 78–90 kg" },
    facts: ["Bred by John Ellman of Glynde, Sussex, around 1800, it is the basis of all the Down breeds.","It became the main sire behind New Zealand's famous Canterbury lamb.","Vineyards use it to graze weeds: it can reach the ground but not the grapes."],
    credit: { author: "Jane Cooper Orkney", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Southdown_Sheep.JPG" },
  },
  {
    slug: "hampshire-down", name: "Hampshire Down", origin: "England", use: "meat",
    spot: { face: "Brown or black face and ears, with white wool over the upper face", fleece: "Thick and white; staple 6–10 cm", size: "Large; ewes ~80 kg, rams ~120 kg" },
    facts: ["It began in 1839, when William Humphrey put a Southdown ram to local Berkshire ewes.","Exported to all five inhabited continents; Argentina and Brazil each have over 10,000.","It helped create breeds as far away as Germany, Poland and Russia."],
    credit: { author: "Jamain", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Hampshire_Down_sheep_J5_(cropped).jpg" },
  },
  {
    slug: "oxford-down", name: "Oxford Down", origin: "England", use: "meat",
    spot: { face: "Brown or black wool on the face and lower legs", fleece: "White, short wool; the heaviest fleece of any Down breed", size: "Very large, the biggest Down breed; rams 110–145 kg, ewes 90–110 kg" },
    facts: ["Created around 1830 near Witney, Oxfordshire, by putting Cotswold rams to Hampshire Down and Southdown ewes.","It grows the most wool of any terminal sire breed.","Rare at home with just over 1000 in the UK, but about 20,000 live worldwide."],
    credit: { author: "Dorothea Witter-Rieder", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Chiltern_Open_Air_Museum_Oxford_Sheep_(cropped).jpg" },
  },
  {
    slug: "dorset-horn", name: "Dorset Horn", origin: "England", use: "dual",
    spot: { face: "White face with characteristic pink nostrils", fleece: "White and thick; staple 8–10 cm", horns: "Both sexes; rams have heavy spiral horns" },
    facts: ["The only British breed that can breed right through winter, sometimes lambing twice a year.","It probably descends from Spanish Merinos crossed with local tan-faced sheep.","Australia bred a hornless version, the Poll Dorset, which soon replaced the horned one in the UK."],
    credit: { author: "Sergei S. Scurfield", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Dorset_sheep.jpg" },
  },
  {
    slug: "portland", name: "Portland", origin: "England", use: "dual",
    spot: { face: "Golden tan face, pale 'spectacles' round the eyes, broad pale muzzle, usually a black nose", fleece: "Cream, short down-type wool; staple 6–9 cm", horns: "Both sexes; rams heavy double spirals, ewes a single crescent", size: "Small" },
    facts: ["Lambs are born fox-red and turn creamy white within a few months.","It was the first British breed able to lamb at any time of year.","Its meat has been prized since the days of King George III."],
    credit: { author: "Acabashi", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:A_Portland_ram_at_Shipley,_West_Sussex,_England.JPG" },
  },
  {
    slug: "wiltshire-horn", name: "Wiltshire Horn", origin: "England", use: "meat",
    spot: { face: "White, like the rest of the sheep", fleece: "White hair coat, sometimes black spots on the undercoat; thick and coarse in winter", horns: "Both sexes; rams add one full spiral a year until mature", size: "Rams ~110 kg, ewes ~68 kg" },
    facts: ["It moults its coat naturally every spring, so it never needs shearing.","Nearly extinct around 1900, yet by 2009 its flock book listed almost 300 flocks.","Its dung once fertilised the wheat fields on the thin chalky Wiltshire Downs."],
    credit: { author: "", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Wiltshire_horn.JPG" },
  },
  {
    slug: "norfolk-horn", name: "Norfolk Horn", origin: "England", use: "dual",
    spot: { face: "Black face, black legs", horns: "Both sexes, larger on rams", size: "Lightly built and long-legged; ewes ~70 kg" },
    facts: ["Called 'flighty', it jumps fences like a goat.","Crossing its ewes with Southdown rams created the Suffolk.","By 1919 just one flock was left, saved by one man, J. D. Sayer."],
    credit: { author: "Evelyn Simak", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Norfolk_Horn_wether.jpg" },
  },
  {
    slug: "leicester-longwool", name: "Leicester Longwool", origin: "England", use: "wool",
    spot: { face: "Wedge-shaped face of white hair with a bluish tinge; black lips and nostrils", fleece: "Dense and lustrous, with a clear crimp from skin to tip", horns: "None" },
    facts: ["It comes from Robert Bakewell's Dishley Leicester, though he didn't breed it himself.","One of the first pure breeds in Australia, from 1826; there it's called the English Leicester.","Gone from North America by the 1930s, it was brought back by Colonial Williamsburg in 1990."],
    credit: { author: "Verity Cridland", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Leicester_Longwool_02.jpg" },
  },
  {
    slug: "bluefaced-leicester", name: "Bluefaced Leicester", origin: "England", use: "wool",
    spot: { face: "Bare head, Roman nose, long upright ears; blue-grey skin shows through fine white hair", fleece: "Light, fine longwool in long curled ringlets", horns: "None (naturally polled)", size: "Large, among the tallest British breeds; ewes ~85 cm and 80 kg, rams ~90 cm and 115 kg" },
    facts: ["Its rams sire the Mules; the Scotch Mule dominates commercial sheep farming.","It was once called the Hexham Leicester, after the town in Northumberland.","Farmers bred it because they wanted crossing rams with dark skin instead of pale."],
    credit: { author: "Magic Foundry", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Ewe_and_lambs_in_the_garden_(cropped).jpg" },
  },
  {
    slug: "wensleydale", name: "Wensleydale", origin: "England", use: "wool",
    spot: { face: "Blue-grey face and ears, bare except a woolly forelock; slightly long, upright ears", fleece: "Purled, lustrous longwool that hangs to the ground", horns: "None (naturally polled)", size: "Among the heaviest British breeds; rams ~126 kg, ewes ~90 kg" },
    facts: ["Its first sire was a famous ram called Bluecap, bred in 1838.","The tuft of wool over its face is called the topping and is usually left unshorn, just for looks.","It helped create the Bluefaced Leicester."],
    credit: { author: "Rictor Norton & David Allen from London, United Kingdom", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Sheep_breeds_(18096851743).jpg" },
  },
  {
    slug: "lincoln", name: "Lincoln Longwool", origin: "England", use: "wool",
    spot: { fleece: "Coarse, wavy, lustrous and long, in broad staples; usually 20–28 cm", size: "Large, the UK's largest; ewes 80–120 kg, rams 120–160 kg" },
    facts: ["The heaviest fleece on record, 21.1 kg, came from a Lincoln ram.","Its wool has been documented at over 80 cm long.","Argentina has 100,000–200,000 of them, while the UK has under 700 ewes."],
    credit: { author: "Jane Cooper Orkney", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Lincoln_Longwool_Sheep.jpg" },
  },
  {
    slug: "cotswold", name: "Cotswold", origin: "England", use: "wool",
    spot: { face: "Bare face, usually white, with a pronounced forelock", fleece: "Lustrous longwool; staple 15–20 cm", horns: "None in either sex", size: "Large and tall; ewes 85–90 kg, rams ~130 kg" },
    facts: ["A Roman carving of a sheep's head found near Bibury in 1964 looks strikingly like a Cotswold.","It reached the USA in 1832, where a Black Cotswold is now its own breed.","Its first breed society died out in the 1920s; a new one started in 1966."],
    credit: { author: "Drichards2", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Cotswold_Sheep_(cropped).JPG" },
  },
  {
    slug: "romney", name: "Romney", origin: "England", use: "dual",
    spot: { face: "Open white face, black nose, wide head, no dark hair on the poll", fleece: "White, long and coarse, growing right down the legs", horns: "None" },
    facts: ["Sheep have grazed Romney Marsh since at least a charter of 697 or 712 AD.","Lamb raised on salt marsh grass and samphire is prized for its sweet, rich flavour.","Bred for wet marshland, it's said to resist foot rot and liver fluke."],
    credit: { author: "CattleGirl at en.wikipedia", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Romneyram1.jpg" },
  },
  {
    slug: "clun-forest", name: "Clun Forest", origin: "England", use: "dual",
    spot: { face: "Narrow, rich dark brown face, bare except a woolly top knot; upright ears", fleece: "Short to medium wool, free of black fibres and kemp; staple ~10 cm", horns: "Historically hornless", size: "Medium-sized and powerfully built" },
    facts: ["Its milk is so rich in butterfat that it's crossed with dairy sheep for creamier cheese.","In its 1950s heyday about 75,000 purebred ewes sold at one yearly sale at Craven Arms.","Writers in 1803 and 1837 described it as white-faced, before crossing darkened its head."],
    credit: { author: "Azuschlag at English Wikipedia", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Ram_of_the_Clun_Forest_breed.jpg" },
  },
  {
    slug: "kerry-hill", name: "Kerry Hill", origin: "Wales", use: "dual",
    spot: { face: "White with black nose and eye markings; black, bare ears set high; white legs with black markings", fleece: "White and fine; staple ~10 cm", horns: "None in either sex", size: "Medium and sturdy; ewes 55–65 kg, rams a little more" },
    facts: ["Named after the village of Kerry (Ceri) near Newtown in Powys.","Taken off the rare breeds watchlist in 2006, though still not very numerous.","Lambing rates often reach 175%, and with plenty of milk the lambs grow fast."],
    credit: { author: "Kerry_Hill.jpg: Alex76 derivative work: Coycan (talk)", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Kerry_Hill_ewe_and_lamb.jpg" },
  },
  {
    slug: "welsh-mountain", name: "Welsh Mountain", origin: "Wales", use: "dual",
    spot: { face: "White, with no wool on forehead or cheeks", fleece: "White, thick and moderately long", horns: "Rams usually curved horns, ewes none", size: "Small", tail: "Long, normally left undocked" },
    facts: ["An 18th-century writer called it 'the most despicable of all types'.","Locals tell of sheep raiding bins in Blaenau Ffestiniog and rolling over cattle grids.","Queen Victoria reportedly demanded Welsh lamb at the royal table."],
    credit: { author: "Vertigogen", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:White_Welsh_Mountain_sheep.jpg" },
  },
  {
    slug: "black-welsh-mountain", name: "Black Welsh Mountain", origin: "Wales", use: "wool",
    spot: { face: "Black, no wool on the face", fleece: "Wholly black; no wool on the legs", horns: "Rams horned, ewes normally polled", size: "Small and hardy" },
    facts: ["Its breed society was founded at the Smithfield Show in 1920.","Every US flock descends from just 2 rams that survived quarantine in 1973.","Scientists crossed it with wild mouflon from Lambay Island to study how wool colour is inherited."],
    credit: { author: "Simon and Alison Downham", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Black_sheep_Herriard_Estate.jpg" },
  },
  {
    slug: "badger-face-welsh", name: "Badger Face Welsh Mountain", origin: "Wales", use: "dual",
    spot: { face: "Torddu: dark face; Torwen: white stripes over the eyes", fleece: "Torddu: white with a dark belly; Torwen: black with a white belly", horns: "Rams horned, ewes polled", size: "Rams ~55 kg, ewes ~45 kg" },
    facts: ["Its Welsh names mean 'black-bellied' (Torddu) and 'white-bellied' (Torwen).","Known for having lots of twins and triplets in good conditions.","It joined the rare breeds watchlist in 2021 after numbers fell 30% since 2013."],
    credit: { author: "Sam Sam", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Badgerface_ewe,_Wales.jpg" },
  },
  {
    slug: "balwen", name: "Balwen", origin: "Wales", use: "dual",
    spot: { face: "Black face with a white blaze", fleece: "Black, fading brown in sun and greying with age; four white socks; medium-soft wool", horns: "Rams horned, ewes naturally polled", size: "Welsh Mountain type", tail: "Undocked, with the last half or more white" },
    facts: ["Its name comes from the Welsh bal, 'blaze', and wen, 'white'.","The winter of 1946–47 left just one ram, so today's Balwens likely all descend from him.","Ewes usually have a single lamb first, but many go on to rear twins or even triplets."],
    credit: { author: "Mick Lobb", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Balwen_Black_Mountain_ewe_and_lamb_-_Frampton_-_geograph.org.uk_-_1763400.jpg" },
  },
  {
    slug: "lleyn", name: "Lleyn", origin: "Wales", use: "dual",
    spot: { },
    facts: ["Named after the Llŷn peninsula in Gwynedd, north-west Wales.","Bred for lots of lambs, good mothering, long life and easy lambing.","It does well grazing both uplands and lowlands."],
    credit: { author: "User:Jackhynes", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Lleyn_sheep_(cropped).jpg" },
  },
  {
    slug: "galway", name: "Galway", origin: "Ireland", use: "dual",
    spot: { face: "White face with a bob of wool on top; dark outer lips, often dark spots on the ears", fleece: "Woolly, with a bob of wool on the legs too", horns: "None (polled)", size: "Large; most ewes 80–85 kg" },
    facts: ["It is Ireland's only recognised native breed.","In 1923 its founders inspected over 6,000 ewes and let only 10% into the new register.","It looks uncannily like old paintings of Robert Bakewell's famous sheep."],
    credit: { author: "Finnegas", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Galway_(Breed_of_Sheep).JPG" },
  },
  {
    slug: "navajo-churro", name: "Navajo-Churro", origin: "USA", use: "wool",
    spot: { face: "Ideally a bare face, ears held out sideways; head and legs can differ in colour from the fleece", fleece: "Double coat: soft undercoat under longer hair; reds, browns, black, white or mixes, often changing with age", horns: "Most rams two or four; ewes often polled or with scurs, some with two or four", size: "Small, light-boned and long-legged; rams 55–85 kg, ewes 40–60 kg", tail: "Long and thin" },
    facts: ["Its wool grows in fourteen natural colours, so Diné weavers can make colourful rugs without dyeing it.","The Diné name Dibé dits’ozí means \"long fleeced sheep\".","Fewer than 450 were left in the 1970s; by 2022 there were over 8,000 again."],
    credit: { author: "Just chaos", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Navajo_Churro_Sheep.jpg" },
  },
  {
    slug: "katahdin", name: "Katahdin", origin: "USA", use: "meat",
    spot: { face: "Plain hair-sheep head, usually without horns", fleece: "Fine hair in any colour; a winter wool undercoat moults by itself in spring, so no shearing", horns: "Usually none (naturally polled)", size: "Medium; rams about 95 kg, ewes about 65 kg" },
    facts: ["The breed started in 1957 with just three hair sheep from St Croix, brought to a farm in Maine.","It is named after Mount Katahdin in Maine.","Once on the endangered watchlist, it \"graduated\" off it in 2013."],
    credit: { author: "Polle Montero", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Katahdin1.png" },
  },
  {
    slug: "barbados-blackbelly", name: "Barbados Blackbelly", origin: "Barbados", use: "meat",
    spot: { fleece: "Hair rather than wool, with the black belly its name refers to", horns: "The mouflon-crossed American Blackbelly rams grow very large horns" },
    facts: ["Unusually for a tropical sheep, ewes have about two lambs per litter on average.","European wool sheep did badly on Barbados; by 1750 only West African hair sheep were left.","Crossed with mouflon it became the American Blackbelly, kept by the hundreds of thousands in Texas."],
    credit: { author: "The original uploader was Jeffz at English Wikipedia.", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Barbados_Black_Belly_at_the_small_ruminant_project_at_Virginia_State_University,_2001_(cropped).jpg" },
  },
  {
    slug: "dorper", name: "Dorper", origin: "South Africa", use: "meat",
    spot: { face: "Black head", fleece: "Short, light coat of wool and hair that sheds by itself in late spring and summer", size: "A fast-growing meat sheep" },
    facts: ["Its name glues together the first syllables of its parents: Dorset Horn and Blackhead Persian.","Its thick skin is the most sought-after sheepskin in the world, sold as \"Cape Glovers\".","It never needs shearing, and young rams can start breeding at five months."],
    credit: { author: "Attiewestraad", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Dorper_ram_in_the_Kalahari_-_South_Africa_.jpg" },
  },
  {
    slug: "corriedale", name: "Corriedale", origin: "New Zealand", use: "dual",
    spot: { face: "White face, dark skin on the nostrils, dark hooves", fleece: "White wool with a long staple of 15–18 cm; ewe fleeces weigh 5–7 kg", horns: "None (polled)", size: "Medium to large; rams 85–105 kg, ewes 65–75 kg" },
    facts: ["In 1970 Uruguay had about 8.5 million Corriedales, roughly half of all its sheep.","It is named after the Corriedale estate in North Otago, New Zealand, where early crossing was tried.","Its wool goes into blankets, rugs, tweeds and even military uniforms."],
    credit: { author: "Bob Nichols (edit: Coycan)", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Corriedale_sheep.JPG" },
  },
  {
    slug: "mouflon", name: "Mouflon", origin: "Mediterranean / West Asia", use: "wild",
    spot: { fleece: "Short reddish to dark brown hair, dark back stripe, black belly and a pale saddle patch", horns: "Rams curl almost a full turn, up to 85 cm; some ewes horned, others not", size: "About 0.9 m at the shoulder; rams about 50 kg, ewes about 35 kg" },
    facts: ["In 2001 a cloned mouflon became the first clone of an endangered mammal to survive past infancy.","It is Cyprus's national animal and appears on its 1, 2 and 5 cent euro coins.","Thought to be the ancestor of all modern domestic sheep."],
    credit: { author: "Charles J. Sharp", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Cyprus_mouflon_(Ovis_gmelini_ophion).jpg" },
  },
  {
    slug: "heidschnucke", name: "Heidschnucke", origin: "Germany", use: "heath",
    spot: { face: "Black head (German Grey Heath)", fleece: "Very long, straggly greyish wool; white types exist too; lambs are born black and get adult markings in their second year", horns: "Both sexes in the German Grey Heath; one white type is polled", tail: "Short and black, a northern short-tailed sheep" },
    facts: ["Its meat tastes gamey and, as Lüneburger Heidschnucke, is a protected origin product in the EU.","Every second Thursday in July, Müden holds Heidschnucke Day with prizes and a ram auction.","Breeding in the 20th century nearly doubled its weight."],
    credit: { author: "Quartl", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Graue_geh%C3%B6rnte_Heidschnucke_qtl1.jpg" },
  },
  {
    slug: "bentheimer-landschaf", name: "Bentheim sheep", origin: "Germany", use: "heath",
    spot: { face: "Dark patches around the eyes", fleece: "White wool, dark patches on the feet", size: "Largest German heath sheep; up to 75 cm at the withers; rams 90–110 kg, ewes up to 75 kg" },
    facts: ["In the 1970s only three breeders in Emsland kept the breed, 50 sheep in all.","It isn't related to the Heidschnucke; its sister breed is the Dutch Schoonebeker.","Every last Saturday in July, Uelsen holds an elite auction of Bentheim rams."],
    credit: { author: "Erich Ferdinand from germany", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Bentheimer_Landschaf_portrait.jpg" },
  },
  {
    slug: "rhon", name: "Rhön sheep", origin: "Germany", use: "meat",
    spot: { face: "Black head with no wool up to behind the ears", horns: "None", size: "Medium to large, long-legged" },
    facts: ["One of the oldest livestock breeds in Germany.","By 1960 only about 300 were left in herdbooks; since 2020 it's off the endangered list.","Its meat is called tender, mild and spicy, and the sheep is now a mascot of the Rhön region."],
    credit: { author: "Grand-Duc", license: "CC BY-SA 3.0 de", url: "https://commons.wikimedia.org/wiki/File:Rh%C3%B6nschaf-Weidberg_bei_Kaltenwestheim_HBP-2019-04-28.jpg" },
  },
  {
    slug: "coburger-fuchsschaf", name: "Coburg fox sheep", origin: "Germany", use: "dual",
    spot: { face: "Narrow red-brown head with slightly drooping ears", fleece: "Lambs golden-yellow to red-brown, the wool fading to a reddish sheen; red-brown legs; many have a dark back stripe", horns: "None", size: "Medium" },
    facts: ["In 2019 a flock of 250 was hired to keep about 120 ha of rough land tidy between Eifel and Hunsrück.","Its wool is made into over 50 products, from shoe insoles to socks and hats.","It has been an officially recognised breed since 1966."],
    credit: { author: "ireas", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:2014-12-30_2144_Coburger_Fuchsschaf.jpg" },
  },
  {
    slug: "skudde", name: "Skudde", origin: "Germany / Baltic", use: "wool",
    spot: { face: "Wedge-shaped head with bristly hair, broad forehead, small sideways ears, black nose", fleece: "Mixed wool, mostly white, rarely brown or black; lambs have rusty markings on neck and legs", horns: "Rams big snail-shell curls and a mane; ewes hornless or small stubs", size: "Smallest German breed; rams 55–60 cm, 35–50 kg; ewes 45–50 cm, 25–40 kg", tail: "Short triangular tail, at most 20 cm" },
    facts: ["In 2017 a small Skudde flock moved into a pen on a high-rise roof in Munich.","Rams often shield a ewe from the rest of the flock while she gives birth.","Its wool is mostly turned into fertiliser."],
    credit: { author: "Lotse", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Museumsdorf_D%C3%BCppel_(2012)_1148-1028-(120).jpg" },
  },
  {
    slug: "brillenschaf", name: "Carinthian spectacled sheep", origin: "Austria / Slovenia", use: "dual",
    spot: { face: "Black rings around the eyes (the \"spectacles\"), ears black from the tips" },
    facts: ["The whole Austrian population goes back to just 17 ewes and 6 rams.","In Slovenia, where it comes from, it is called Jezersko-solčavska ovca.","In 1984 it was the very first \"endangered breed of the year\" in Germany."],
    credit: { author: "Naturpuur", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:K%C3%A4rntner_Brillenschaft_und_L%C3%A4mmchen.jpg" },
  },
  {
    slug: "steinschaf", name: "Tyrolean stone sheep", origin: "Austria", use: "dual",
    spot: { face: "Rams have a strong Roman nose; pointed ears sticking straight out; woolly forehead", fleece: "Silky, glossy coarse wool with longer outer hair; white, grey with black head and legs, or black; grey ones are born black", horns: "Rams big, evenly curved snail horns; ewes usually none or small buds", size: "Large-framed; 75–90 kg, rams over 90 kg" },
    facts: ["It is the heraldic animal of Tux: a silver ram's head on green.","Its use in once-popular ram fights may have helped save it from dying out.","Thought to be the oldest sheep breed of Tyrol."],
    credit: { author: "Dguendel", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Wien-Sch%C3%B6nbrunn,_Zoo,_der_Haidachhof,_Stall,_Tiroler_Steinschaf.JPG" },
  },
  {
    slug: "engadine", name: "Engadine sheep", origin: "Switzerland", use: "dual",
    spot: { face: "Dark face, convex Roman profile, long drooping ears", fleece: "Fox-red, can fade in the sun" },
    facts: ["Its dark face and drooping ears look monkish, giving it names like Paterschaf, the priest's sheep.","It nibbles woody stems and helps stop invasive green alder taking over Alpine pastures.","It can lamb every seven to eight months, often with twins."],
    credit: { author: "Christian Gazzarin", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Engadinerschaf_mit_L%C3%A4mmern,_St._Gallen_(Schweiz).jpg" },
  },
  {
    slug: "bergamasca", name: "Bergamasca", origin: "Italy", use: "meat",
    spot: { fleece: "White", size: "Large; rams about 105 kg and 90 cm, ewes about 82 kg and 80 cm" },
    facts: ["Lombard flocks spend summers on Alpine pastures and winters down in the Po Valley.","Though from Bergamo, over 80% of registered Bergamascas now live in Teramo, Abruzzo.","Breeders often cross it with other meat breeds to get more meat."],
    credit: { author: "Томасина", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Bergamasca_Sheep_in_Bulgaria_02.jpg" },
  },
  {
    slug: "blackhead-persian", name: "Blackhead Persian", origin: "Somalia", use: "meat",
    spot: { face: "All-black head and neck with long hanging ears, sharply edged against the white body", fleece: "White hair, no wool", horns: "None in either sex", size: "Rams about 68 kg, ewes about 52 kg", tail: "Fat stored on the rump and base of the tail" },
    facts: ["Despite its name it comes from Somalia, not Persia.","It was bred for its fatty tail, a reserve in dry times and prized for cooking.","Crossed with the Dorset Horn it gave rise to the Dorper."],
    credit: { author: "shi zhao from beijing, china", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Sheep_in_Pretoria_SA.jpg" },
  },
  {
    slug: "cameroon", name: "Cameroon sheep", origin: "West Africa", use: "meat",
    spot: { face: "Black markings on the head", fleece: "Dense, close-lying hair, mostly brown with black belly, head and legs; a winter undercoat shed in spring", horns: "Rams sickle-shaped horns and a mane; ewes none", size: "Small; rams 45–60 kg and 60–70 cm, ewes 35–50 kg", tail: "Naturally short, never docked" },
    facts: ["It may first have reached Europe as food on board ships.","Ewes can lamb three times in two years and are mature at just 4–5 months.","It usually lives 10–12 years, but up to 20 in a zoo."],
    credit: { author: "AnRo0002", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:20150603Schafe_Hockenheim.jpg" },
  },
  {
    slug: "gulf-coast-native", name: "Gulf Coast Native", origin: "USA", use: "wool",
    spot: { face: "Bare face, no wool", fleece: "Light wool with some hair, 6–10 cm long; usually white, sometimes brown, black or spotted; bare belly and legs", horns: "Polled or horned, in both sexes", size: "Small and fine-boned; ewes up to about 82 kg, rams 91 kg, often much smaller" },
    facts: ["By the mid 20th century it supplied nearly all the raw wool of the American South.","For decades flocks roamed free in the South: they adapted to the climate or died.","Also called Louisiana Scrub or Pineywoods Native; it shrugs off foot rot and worms."],
    credit: { author: "Jenny from Tallahassee, USA", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Gulf_Coast_native_sheep_close-up.jpg" },
  },
  {
    slug: "argali", name: "Argali", origin: "Central Asia", use: "wild",
    spot: { face: "Yellowish-white face; rams have a whitish neck ruff", fleece: "Light yellow to reddish-brown or dark grey-brown, darker back, yellowish-white rump; salt-and-pepper spots in summer", horns: "Rams huge corkscrews, up to 190 cm and 23 kg; ewes much smaller, under 60 cm", size: "Largest wild sheep; 85–135 cm at the shoulder; rams 97–328 kg, ewes 43–100 kg", tail: "Very short, 9.5–17 cm, the shortest of any wild sheep" },
    facts: ["When two rams crash heads, the bang can be heard up to 800 m away.","Its name is simply the Mongolian word for wild sheep.","The Pamir race is called Marco Polo sheep, as that traveller first described it."],
    credit: { author: "James Eaton", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Ovis_ammon_350434313.jpg" },
  },
  {
    slug: "urial", name: "Urial", origin: "Central & South Asia", use: "wild",
    spot: { horns: "Rams large, curling outwards and back behind the head, up to 100 cm; ewes short and compressed", size: "Rams 80–90 cm at the shoulder" },
    facts: ["Its scientific name, Ovis vignei, honours Godfrey Vigne (1801–1863).","It lives in the Pamirs, Hindu Kush and Himalayas, up to 4,500 m high.","In the rut each ram gathers four or five ewes."],
    credit: { author: "Saeed Davari", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Parvand_wildlife_refuge_of_Sabzevar_001.jpg" },
  },
  {
    slug: "bighorn", name: "Bighorn sheep", origin: "North America", use: "wild",
    spot: { face: "Scent glands at the front corner of each eye", fleece: "Light brown to grey or chocolate brown, with a white rump and white backs to all four legs", horns: "Rams big curved horns, often with \"broomed\" worn tips; ewes shorter, straighter ones", size: "Rams 58–143 kg, 90–105 cm at the shoulder; ewes 34–91 kg, 75–90 cm" },
    facts: ["A ram's horns can weigh up to 14 kg, as much as all the bones in his body.","Lewis and Clark called them \"argalia\", mistaking them for the Asian argali.","Andy Warhol made a print of a bighorn ram for his 1983 Endangered Species series."],
    credit: { author: "YellowstoneNPS", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Bighorn_sheep_grazing_in_Gardiner,_Montana_(53515677710).jpg" },
  },
  {
    slug: "ryeland", name: "Ryeland", origin: "England", use: "meat",
    spot: { face: "Small white woolly head, smaller than most terminal sires", fleece: "White, kemp-free wool that resists felting; staple 8–10 cm", horns: "None, naturally hornless", size: "Blocky and compact; black hooves" },
    facts: ["Seven centuries ago the monks of Leominster grazed it on rye pastures, which gave it its name.","Queen Elizabeth I loved her 'Lemster' wool stockings so much she would wear no other wool.","So hardy that Sir Joseph Banks said Ryelands 'deserve a niche in the temple of famine'."],
    credit: { author: "Michael Garlick", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Allwood_Green,_Lines_Farm,_Large_field_with_grazing_Ryeland_sheep_-_geograph.org.uk_-_6664944.jpg" },
  },
  {
    slug: "shropshire", name: "Shropshire", origin: "England", use: "meat",
    spot: { face: "Dark brown to soft black face and ears, with a cap of white wool over the poll and cheeks", fleece: "White, dense, fine wool; legs woolly too", horns: "None (polled)", size: "Medium; rams about 80–110 kg, ewes 65–90 kg" },
    facts: ["Its breeders founded the world's first sheep breed society and flock book in 1882.","Around 1900 it was the most numerous sheep breed in the whole United States.","It won't nibble conifers, so Christmas tree farmers use it to keep the grass short."],
    credit: { author: "Steven Walling", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Shropshire_Clark_County_fair.JPG" },
  },
  {
    slug: "dorset-down", name: "Dorset Down", origin: "England", use: "meat",
    spot: { face: "Dark brown face, with wool over the forehead", fleece: "Short white wool", horns: "None", size: "Medium-sized and robust" },
    facts: ["It came about in the early 1800s by crossing local and Hampshire ewes with Southdown rams.","Despite the name it's no close relative of the white-faced Dorset Horn.","It was a favourite UK terminal sire until Continental breeds like the Texel arrived."],
    credit: { author: "Saruman", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Mouton_Dorset_Down.JPG" },
  },
  {
    slug: "exmoor-horn", name: "Exmoor Horn", origin: "England", use: "wool",
    spot: { face: "White face, often with a pink nose", fleece: "Dense white wool", horns: "Horned; both ewes and rams curl round" },
    facts: ["It descends from sheep that roamed the Exmoor moors for several hundred years.","In 1947 over a quarter of the sheep on Somerset's Exmoor were pure Exmoor Horns.","Of about 19,000 registered breeding ewes, around 15,000 still live on Exmoor itself."],
    credit: { author: "Colin Smith", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Exmoor_Horn_Sheep_-_geograph.org.uk_-_2912061.jpg" },
  },
  {
    slug: "derbyshire-gritstone", name: "Derbyshire Gritstone", origin: "England", use: "meat",
    spot: { face: "Black and white face", fleece: "White, finer than most hill breeds", horns: "None (polled)", size: "Large for a hill sheep" },
    facts: ["One of the oldest British breeds, a hardy sheep of the hills.","You'll mostly find it around Derbyshire, Cheshire, Yorkshire and Lancashire.","Its fleece is finer than most hill breeds, yet it's kept mainly for meat."],
    credit: { author: "Jeff Buck", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Derbyshire_Gritstone_Sheep_-_geograph.org.uk_-_7094634.jpg" },
  },
  {
    slug: "whitefaced-woodland", name: "Whitefaced Woodland", origin: "England", use: "wool",
    spot: { face: "Broad white face, muzzle often pink, golden eyes; no black rings round the eyes", fleece: "White and fine for a hill breed; staple 15–20 cm", horns: "Both sexes; rams have heavy spiralling horns", size: "One of the largest British hill breeds", tail: "Distinctly muscular; rams' tails are traditionally left long" },
    facts: ["Also called the Penistone sheep, after a Yorkshire town with sheep sales since 1699.","Its breed standard asks for golden eyes and horns that never look goat-like.","Rams traditionally keep their long tails, while ewes' tails are docked."],
    credit: { author: "Mark Hogan from London, UK, USA", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Sheep_at_Freightliner_Farm.jpg" },
  },
  {
    slug: "llanwenog", name: "Llanwenog", origin: "Wales", use: "meat",
    spot: { face: "Black face with a tuft of wool on the forehead", fleece: "White, high-quality wool of medium length; staple about 7.5 cm", horns: "None", size: "Medium; rams 90 kg or more, ewes about 55 kg; black legs" },
    facts: ["Bred in the Teifi Valley in the 1800s, partly from the now-extinct Llanllwni sheep.","Most ewes have twins, and twin lambs reach almost 20 kg of carcass in just 56 days.","So placid and easy to handle that it can winter indoors without stress."],
    credit: { author: "John Haynes", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Llanwenog_sheep_near_Erw%27r-dalar_-_geograph.org.uk_-_2938885.jpg" },
  },
  {
    slug: "blue-texel", name: "Blue Texel", origin: "Netherlands", use: "meat",
    spot: { face: "Dark face with paler markings around the eyes and muzzle", fleece: "Blue-grey wool, a colour variety of the Texel", horns: "None" },
    facts: ["Around 1968 a Frisian farmer found a blue-grey ram lamb born alongside two white ones, and bred on from it.","Blue lambs were long ignored until deliberate breeding for the colour began in the 1970s.","Its own flock book and breed society were started by seven breeders in 1983."],
    credit: { author: "Lh", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Blauwetexelaar.jpg" },
  },
  {
    slug: "north-of-england-mule", name: "North of England Mule", origin: "England", use: "dual",
    spot: { face: "White with dark patches, from its Swaledale mother", fleece: "White wool", horns: "None" },
    facts: ["Not a breed but a cross: a Bluefaced Leicester ram with a Swaledale ewe.","Mule ewes are usually crossed again with a Suffolk or Texel ram to breed lambs for meat."],
    credit: { author: "Mike Quinn", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Mules_at_Middle_Farm_-_geograph.org.uk_-_6379249.jpg" },
  },
  {
    slug: "roussin", name: "Roussin de la Hague", origin: "France", use: "meat",
    spot: { face: "Brown to dark, wool-free face with lively eyes and high-set upright ears", fleece: "White, half-long wool that leaves the head and legs bare", horns: "None", size: "Large; ewes 70–90 kg, rams 100–130 kg" },
    facts: ["It comes from the windy tip of the Cotentin in Normandy, where nearly all 7,000–8,000 ewes still live.","It is raised as pré-salé lamb, grazed on salt meadows by the sea.","An annual fair in Jobourg celebrates the breed every August."],
    credit: { author: "HaguardDuNord", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Digulleville_-_Roussins_zoom.jpg" },
  },
  {
    slug: "karakachan", name: "Karakachan", origin: "Bulgaria", use: "dual",
    spot: { face: "Bare head, black skin around the eyes and nose", fleece: "Coarse, shaggy wool growing 25–40 cm a year, mostly black, grey or brown, rarely white", horns: "Rams have long spiral horns; ewes are mostly hornless", size: "Small and low; ewes 25–35 kg, rams 35–55 kg", tail: "Short, just past the hocks, with some fat at the root" },
    facts: ["Sheep looking much like it appear on pottery from the heyday of the Thracians.","Nomadic Karakachan shepherds walked it between summer mountains and winter pastures by the Aegean.","Its long, stringy fleece lets rain run off fast, keeping the sheep dry in mountain downpours."],
    credit: { author: "Izvora", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Karakachan_Sheep_3.JPG" },
  },
  {
    slug: "churra", name: "Churra", origin: "Spain", use: "dual",
    spot: { face: "White with dark rings around the eyes and a dark muzzle", fleece: "Coarse white wool, good for carpets" },
    facts: ["Its name simply means 'coarse-woolled'.","Conquistadors took it to the Americas, where it gave rise to the Navajo-Churro.","In Zamora its milk is made into Zamorano cheese."],
    credit: { author: "Churroteo", license: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Sementales_raza_churra.jpg" },
  },
  {
    slug: "latxa", name: "Latxa", origin: "Spain", use: "milk",
    spot: { face: "Short hair, black or reddish blonde", fleece: "Very long, coarse wool that almost reaches the ground", horns: "Rams have long spiral horns; ewes are hornless or short-horned", size: "Small to medium; 65–75 cm tall" },
    facts: ["Its milk, unpasteurised, goes into the Basque Idiazábal and Roncal cheeses.","Flocks are walked up to mountain pastures for summer, some still milked by hand up there.","'Latxa' means rough in Basque, after its coarse wool."],
    credit: { author: "Josemari Gutiérrez", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Pecore_latxa_navarra.jpg" },
  },
  {
    slug: "manchega", name: "Manchega", origin: "Spain", use: "dual",
    spot: { face: "White face with long drooping ears", fleece: "White wool" },
    facts: ["Only Manchega lambs can be sold as protected 'Cordero Manchego' meat.","Lambs must drink their mother's milk for at least 30 days.","Farms keep it for both milking and meat."],
    credit: { author: "Alfaropaco", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:IGP_Cordero_Manchego.jpg" },
  },
  {
    slug: "sarda", name: "Sardinian sheep", origin: "Italy", use: "milk",
    spot: { face: "White and wool-free, sometimes with flecks of colour", fleece: "Long, coarse white wool, bare lower legs", horns: "Ewes hornless; rams may have small stubs", size: "Medium; ewes ~42 kg, rams ~59 kg" },
    facts: ["Italy's most numerous sheep, around five million of them.","Most of its milk becomes pecorino sardo or pecorino romano cheese.","In Tunisia it is known as the Sicilo-Sarde."],
    credit: { author: "gerlos from Italy", license: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Pecora_Vanitosa.jpg" },
  },
];

export const BREEDS_BY_SLUG = new Map(BREEDS.map((b) => [b.slug, b]));

export const breedPhoto = (slug: string) => `/breeds/${slug}.jpg`;

/** Your own photo from a sighting (served by /api/breeds/photo/[id]). */
export const sightingPhotoUrl = (photoId: string) => `/api/breeds/photo/${photoId}`;

/** The grid's order: breeds you've spotted first (newest sighting first), then the rest A–Z. */
export function orderBreeds(breeds: Breed[], lastSeen: Map<string, string>): Breed[] {
  return [...breeds].sort((a, b) => {
    const sa = lastSeen.get(a.slug);
    const sb = lastSeen.get(b.slug);
    if (sa && sb) return sb.localeCompare(sa) || a.name.localeCompare(b.name);
    if (sa || sb) return sa ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

/** Days step this far through the list; it must share no factor with BREEDS.length so every breed comes up (checked in the test). */
const BREED_OF_DAY_STEP = 37;

/** The same breed all day, a different one each day; the list is grouped by country, so it jumps around instead of walking it. */
export function breedOfDay(todayKey: string): Breed {
  const day = Math.floor(Date.parse(`${todayKey}T00:00:00Z`) / 86_400_000);
  const i = (day * BREED_OF_DAY_STEP) % BREEDS.length;
  return BREEDS[(i + BREEDS.length) % BREEDS.length];
}

export const MAX_PLACE_LENGTH = 80;
export const MAX_NOTE_LENGTH = 280;
