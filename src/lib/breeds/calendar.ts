// Pure: the sheep year, one entry per month, for /sheep/calendar and the Home tile.
// A typical lowland flock in Ireland, the UK and Belgium (northern hemisphere); hill flocks run about a month later.

export type SheepMonth = {
  month: string;
  /** The season's word, as farmers say it. */
  title: string;
  /** ≤ 40 characters, for the Home tile line. */
  short: string;
  /** What the word means, in plain English. */
  means: string;
  /** What the farmer is doing. */
  happening: string;
  /** What you can see from the road. */
  lookFor: string;
};

export const SHEEP_YEAR: SheepMonth[] = [
  {
    month: "January",
    title: "Scanning",
    short: "counting the lambs inside",
    means: "An ultrasound scan of each ewe shows how many lambs she carries: none, one, two or three.",
    happening: "Ewes carrying twins or triplets get more feed than those with one, so every lamb is born strong.",
    lookFor: "A coloured dot or stripe on a ewe's back, which tells the farmer how many lambs she's having.",
  },
  {
    month: "February",
    title: "Early lambing",
    short: "the first lambs, in the sheds",
    means: "Lambing is the ewes giving birth. Early flocks start now, mostly indoors out of the cold.",
    happening: "Long nights in the lambing shed: checking ewes, helping difficult births and getting lambs to drink.",
    lookFor: "Sheds lit up at night, and the first tiny lambs, sometimes in little plastic coats.",
  },
  {
    month: "March",
    title: "Lambing",
    short: "lambs in the fields",
    means: "The busiest weeks of the year for lowland flocks: most ewes give birth now.",
    happening: "Ewes and their lambs are marked with the same sprayed number, so each lamb can be matched to its mother.",
    lookFor: "A ewe and her lambs with the same number on their sides, and lambs huddled behind walls out of the wind.",
  },
  {
    month: "April",
    title: "Hill lambing",
    short: "hill flocks lamb as the grass comes",
    means: "Sheep on hills and mountains give birth later, when there is grass up there to feed them.",
    happening: "Lowland lambs get ear tags and their tails ringed; on the hills the lambing starts.",
    lookFor: "Lambs racing each other and jumping straight up in the air in the evenings.",
  },
  {
    month: "May",
    title: "Lambs at foot",
    short: "lambs still at their mothers' side",
    means: "'At foot' means the lambs still run with their mothers and drink their milk.",
    happening: "The grass grows fastest now, so ewes make plenty of milk and lambs grow quickly.",
    lookFor: "Fields of ewes with one or two lambs each, the lambs already half their mothers' height.",
  },
  {
    month: "June",
    title: "Shearing",
    short: "fleeces off for summer",
    means: "Shearing is clipping off the whole fleece in one piece, once a year, so the sheep keeps cool and clean.",
    happening: "A good shearer takes a couple of minutes per sheep; the fleeces are rolled up and packed in big bags.",
    lookFor: "Suddenly thin, bright white ewes next to lambs that still have their wool.",
  },
  {
    month: "July",
    title: "Fly season",
    short: "keeping the flies off",
    means: "Fly strike is when blowflies lay eggs in dirty or damp wool and the maggots eat into the skin.",
    happening: "Sheep are sprayed against flies and their back ends are clipped clean, which is called dagging.",
    lookFor: "Sheep with a wet stripe of spray down their back, or being run through a race to be treated.",
  },
  {
    month: "August",
    title: "Weaning",
    short: "lambs moved off their mothers",
    means: "Weaning is taking the lambs, now three or four months old, away from their mothers for good.",
    happening: "Lambs go to fresh grass of their own; the ewes go onto poorer grass so their milk dries up.",
    lookFor: "A few days of very loud bleating, with ewes and lambs calling to each other across the fields.",
  },
  {
    month: "September",
    title: "Flushing",
    short: "ewes onto the best grass",
    means: "Flushing is giving the ewes the best grass before mating, so more of them carry twins.",
    happening: "Every ewe is checked (teeth, udder, feet) and old ewes are sold; new rams are bought at ram sales.",
    lookFor: "Ewes on lush green fields, and trailers of rams heading to and from the sales.",
  },
  {
    month: "October",
    title: "Tupping",
    short: "coloured marks on the ewes' rumps",
    means: "Tupping is the rams, called tups, going in with the ewes to mate.",
    happening: "Each ram wears a raddle, a harness with a crayon on his chest, so every ewe he mates gets a coloured rump.",
    lookFor: "Ewes with blue, green, red or orange backsides, and a ram in a harness among them.",
  },
  {
    month: "November",
    title: "Raddle colours",
    short: "a new crayon colour every 17 days",
    means: "The raddle crayon is changed to a new colour about every 17 days, the length of a ewe's cycle.",
    happening: "The colour tells the farmer when each ewe will lamb; a second colour on the same ewe means she didn't take the first time.",
    lookFor: "Ewes with two different colours on their rump: those will lamb a little later.",
  },
  {
    month: "December",
    title: "In lamb",
    short: "pregnant ewes, rams out",
    means: "'In lamb' means pregnant. A ewe carries her lambs for about five months.",
    happening: "The rams come out, and the ewes get extra winter feed or go into sheds in bad weather.",
    lookFor: "Ewes gathered round hay racks or feed troughs, and rams on their own in a separate field.",
  },
];

/** The month the day falls in, from its "YYYY-MM-DD" key (never the server clock). */
export function seasonOf(todayKey: string): SheepMonth {
  return SHEEP_YEAR[Number(todayKey.slice(5, 7)) - 1];
}

/** The other eleven months in order, starting with next month. */
export function comingUp(todayKey: string): SheepMonth[] {
  const now = Number(todayKey.slice(5, 7)) - 1;
  return Array.from({ length: 11 }, (_, i) => SHEEP_YEAR[(now + 1 + i) % 12]);
}
