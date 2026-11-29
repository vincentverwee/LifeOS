import Link from "next/link";
import { BirthdayParty } from "@/components/home/BirthdayParty";
import { HomeContent } from "@/components/home/HomeContent";
import { QuickRail } from "@/components/home/QuickRail";
import { hourIn, railSections, sectionsInOrder } from "@/components/home/TileBodies";
import { cookies } from "next/headers";
import { HOME_TILES_COOKIE } from "@/lib/homeTiles";
import { birthdayNote } from "@/lib/birthday";
import { getHomeAlerts } from "@/lib/data/homeAlerts";
import { getHomeMoods } from "@/lib/data/homeMoods";
import { dayKeyIn, getTimeZone } from "@/lib/today";

export const metadata = { title: "Home preview" };

type Frame = "phone" | "full";

/** One pill of the segmented switch at the top, as a link. */
function Choice({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`btn flex min-h-11 flex-1 shrink-0 px-3 text-sm whitespace-nowrap ${
        active ? "bg-surface text-foreground shadow-sm" : "text-ink-muted hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}

/**
 * Not linked anywhere: Home (with its quick column) in a phone-sized box, to
 * judge phone layouts on a laptop. ?frame=phone shows it in a
 * phone-sized box (390 wide), ?frame=full at full size.
 */
export default async function PreviewPage({ searchParams }: PageProps<"/preview">) {
  const params = await searchParams;
  const frame: Frame = params.frame === "full" ? "full" : "phone";
  // ?birthday=1 plays the cat deployment's birthday party (src/lib/birthday.ts) whatever the date.
  const birthday = params.birthday === "1";
  // ?slot=dawn|day|dusk|night shows the hero for another time of day.
  const slot = (["dawn", "day", "dusk", "night"] as const).find((x) => x === params.slot);
  const q = (f: Frame, b: boolean) => `/preview?frame=${f}${b ? "&birthday=1" : ""}${slot ? `&slot=${slot}` : ""}`;
  const tz = await getTimeZone();
  const todayKey = dayKeyIn(tz);
  const tiles = (await cookies()).get(HOME_TILES_COOKIE)?.value;
  const sections = railSections(tiles);
  const alerts = getHomeAlerts(todayKey);
  const moods = getHomeMoods(sections.map((s) => s.kind), todayKey, hourIn(tz));

  const body = (
    <QuickRail sections={sections} alerts={alerts} moods={moods} contained={frame === "phone"}>
      <HomeContent tz={tz} todayKey={todayKey} sections={sectionsInOrder(tiles).filter((s) => s.on)} framed={frame === "phone"} slot={slot} />
    </QuickRail>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-foreground">Home preview</h1>
        <p className="text-sm text-ink-muted">
          Home as it is. Swipe left anywhere (or tap the tab on the right edge) for the quick column.
        </p>
        <div className="flex flex-wrap gap-2">
          <div className="flex flex-1 gap-1 rounded-full bg-surface-muted p-1 sm:max-w-sm">
            <Choice href={q("phone", birthday)} active={frame === "phone"}>
              Phone frame
            </Choice>
            <Choice href={q("full", birthday)} active={frame === "full"}>
              Full width
            </Choice>
          </div>
          <div className="flex flex-1 gap-1 rounded-full bg-surface-muted p-1 sm:max-w-sm">
            <Choice href={q(frame, false)} active={!birthday}>
              Normal day
            </Choice>
            <Choice href={q(frame, true)} active={birthday}>
              Birthday 🎂
            </Choice>
          </div>
        </div>
      </div>

      {frame === "phone" ? (
        // An iPhone-sized screen; Home scrolls inside it like on the phone.
        <div className="relative mx-auto h-[796px] w-[390px] max-w-full overflow-hidden rounded-[2.5rem] border-8 border-foreground/80 bg-background shadow-xl">
          {birthday && <BirthdayParty todayKey={todayKey} note={birthdayNote()} force contained />}
          {body}
        </div>
      ) : (
        <>
          {birthday && <BirthdayParty todayKey={todayKey} note={birthdayNote()} force />}
          {body}
        </>
      )}
    </div>
  );
}
