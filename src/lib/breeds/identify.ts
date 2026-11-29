// Pure: the "which sheep is this?" key. Answers narrow the breeds; a wrong answer only lowers a
// breed's score, and the next question is the one that best splits the breeds still in the running.
// "Where are you?" always comes first: a breed not usually seen there counts as one mismatch, so
// local breeds lead and others only turn up among the closest when nothing local fits.
import { BREEDS, type Breed } from "./breeds";
import { TRAITS } from "./traits";

export const QUESTIONS = [
  {
    trait: "region",
    question: "Where are you?",
    options: [
      ["benelux", "Belgium or the Netherlands"],
      ["france", "France"],
      ["britain", "Great Britain"],
      ["ireland", "Ireland"],
      ["germany-alps", "Germany, Austria or Switzerland"],
      ["nordic", "Scandinavia or Iceland"],
      ["south-europe", "Spain, Italy or the Balkans"],
      ["elsewhere", "Somewhere else"],
    ],
  },
  {
    trait: "face",
    question: "What does the face look like?",
    options: [
      ["white", "White"],
      ["black", "Black"],
      ["brown", "Brown or red"],
      ["marked", "Pale with dark patches, rings or stripes"],
      ["speckled", "Speckled"],
    ],
  },
  {
    trait: "body",
    question: "What colour is the coat?",
    options: [
      ["white", "White or cream"],
      ["grey", "Grey"],
      ["brown", "Brown or red"],
      ["black", "Black"],
      ["patchy", "Spotted or two-tone"],
    ],
  },
  {
    trait: "coat",
    question: "What kind of coat?",
    options: [
      ["woolly", "Dense wool"],
      ["long", "Long locks or shaggy"],
      ["hair", "Smooth hair, no real wool"],
    ],
  },
  {
    trait: "horns",
    question: "Horns?",
    options: [
      ["none", "No horns"],
      ["rams", "Only the rams"],
      ["both", "Ewes too"],
      ["many", "Four or more horns"],
    ],
  },
  {
    trait: "ears",
    question: "How are the ears?",
    options: [
      ["upright", "Standing up"],
      ["sideways", "Sticking out sideways"],
      ["drooping", "Long and hanging"],
    ],
  },
  {
    trait: "legs",
    question: "Wool on the legs?",
    options: [
      ["bare", "Bare legs"],
      ["woolly", "Wool down the legs"],
    ],
  },
  {
    trait: "size",
    question: "How big is it?",
    options: [
      ["small", "Small"],
      ["medium", "Medium"],
      ["large", "Large"],
    ],
  },
  {
    trait: "tail",
    question: "What about the tail?",
    options: [
      ["short", "Short"],
      ["long", "Long"],
      ["fat", "Fat tail or rump"],
    ],
  },
] as const;

export type Question = (typeof QUESTIONS)[number];
export type Trait = Question["trait"];
export type TraitValue<T extends Trait> = Extract<Question, { trait: T }>["options"][number][0];
export type BreedTraits = { [T in Trait]: TraitValue<T>[] };

/** trait → the picked value, or null = "Not sure" (asked, but no answer). */
export type Answers = Partial<Record<Trait, string | null>>;

/** How many answered traits this breed doesn't allow (0 = fits everything so far). */
export function mismatches(slug: string, answers: Answers): number {
  const traits = TRAITS[slug];
  let n = 0;
  for (const [trait, value] of Object.entries(answers) as [Trait, string | null][]) {
    if (value && !(traits[trait] as string[]).includes(value)) n++;
  }
  return n;
}

export type Match = { breed: Breed; misses: number };

/** Every breed, best fits first (fewest mismatches, then A–Z). */
export function matches(answers: Answers): Match[] {
  return BREEDS.map((breed) => ({ breed, misses: mismatches(breed.slug, answers) })).sort(
    (a, b) => a.misses - b.misses || a.breed.name.localeCompare(b.breed.name),
  );
}

/** The breeds still in the running: those with the fewest mismatches. */
export function leaders(answers: Answers): Match[] {
  const all = matches(answers);
  return all.filter((m) => m.misses === all[0].misses);
}

/** Easy to see from across a field; asked before size, ears, legs and tail while they still help. */
const EASY = new Set<Trait>(["face", "body", "coat", "horns"]);

/**
 * The unasked question that best splits the leaders: the one whose biggest answer group is the
 * smallest, easy questions first. Null when one breed is left or no question tells the leaders apart any more.
 */
export function nextQuestion(answers: Answers): Question | null {
  if (!("region" in answers)) return QUESTIONS[0];
  return bestSplit(answers, true) ?? bestSplit(answers, false);
}

function bestSplit(answers: Answers, easy: boolean): Question | null {
  const pool = leaders(answers);
  if (pool.length <= 1) return null;
  let best: Question | null = null;
  let bestWorst = pool.length;
  for (const q of QUESTIONS) {
    if (q.trait === "region" || q.trait in answers || EASY.has(q.trait) !== easy) continue;
    const worst = Math.max(
      ...q.options.map(([value]) => pool.filter((m) => (TRAITS[m.breed.slug][q.trait] as string[]).includes(value)).length),
    );
    if (worst < bestWorst) {
      best = q;
      bestWorst = worst;
    }
  }
  return best;
}
