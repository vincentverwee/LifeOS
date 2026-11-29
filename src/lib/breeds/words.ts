// Pure: farmers' sheep words, for "Word of the day" (Home tile, /sheep) and the list on /sheep/calendar.
// British and Irish usage; some words vary by region.

export type SheepWord = { word: string; /** ≤ 60 characters, so the Home tile line stays short. */ means: string };

export const SHEEP_WORDS: SheepWord[] = [
  { word: "Ewe", means: "a female sheep" },
  { word: "Ram", means: "an uncastrated male sheep, kept for breeding" },
  { word: "Tup", means: "another word for a ram, mostly in the north" },
  { word: "Wether", means: "a castrated male sheep" },
  { word: "Lamb", means: "a sheep under a year old" },
  { word: "Hogget", means: "a young sheep from weaning until its first shearing" },
  { word: "Gimmer", means: "a young ewe that hasn't had a lamb yet" },
  { word: "Shearling", means: "a sheep that has been shorn once" },
  { word: "Theave", means: "a young ewe in her first year of breeding" },
  { word: "Cade lamb", means: "an orphan lamb raised on a bottle" },
  { word: "Fleece", means: "the wool from one sheep, shorn in one piece" },
  { word: "Staple", means: "a lock of wool; its length is the staple length" },
  { word: "Crimp", means: "the natural waves along each wool fibre" },
  { word: "Lanolin", means: "the grease in wool that keeps a sheep dry" },
  { word: "Kemp", means: "coarse, brittle hairs mixed in with the wool" },
  { word: "Raddle", means: "a crayon harness on a ram that marks the ewes" },
  { word: "Tupping", means: "the mating season, when the rams go in" },
  { word: "Flushing", means: "good grass before mating, for more twins" },
  { word: "Scanning", means: "an ultrasound to count the lambs in each ewe" },
  { word: "In lamb", means: "pregnant" },
  { word: "Flock", means: "a group of sheep kept and grazed together" },
  { word: "Lambing", means: "the weeks when the ewes give birth" },
  { word: "Mothering up", means: "pairing each lamb with its own mother" },
  { word: "Weaning", means: "taking lambs off their mothers for good" },
  { word: "Dagging", means: "clipping dirty wool from a sheep's back end" },
  { word: "Fly strike", means: "maggots from blowflies eating into the skin" },
  { word: "Crutching", means: "shearing round the tail and back legs" },
  { word: "Cast", means: "a sheep stuck on its back that can't get up" },
  { word: "Hefted", means: "a hill flock that knows its own patch, without fences" },
  { word: "Crook", means: "a shepherd's stick with a hook for catching sheep" },
  { word: "Fold", means: "a pen where sheep are kept, often overnight" },
  { word: "Broken mouth", means: "an older sheep that has started losing teeth" },
  { word: "Full mouth", means: "a sheep with all eight adult front teeth" },
  { word: "Polled", means: "naturally without horns" },
  { word: "Mule", means: "a cross of a hill ewe and a longwool ram" },
];

/** The same word all day, a different one each day (steps 11; 11 shares no factor with the list length). */
export function wordOfDay(todayKey: string): SheepWord {
  const day = Math.floor(Date.parse(`${todayKey}T00:00:00Z`) / 86_400_000);
  const n = SHEEP_WORDS.length;
  return SHEEP_WORDS[(((day * 11) % n) + n) % n];
}
