import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { AddGiftForm } from "@/components/people/AddGiftForm";
import { WishRow } from "@/components/people/WishRow";
import { findPartnerPerson, getWishes } from "@/lib/data/people";
import { getPartnerWantlist, partnerName } from "@/lib/data/partner";

export default async function WantlistPage() {
  const name = partnerName();
  const [wishes, theirs, person] = await Promise.all([
    getWishes(),
    getPartnerWantlist(),
    name ? findPartnerPerson(name) : null,
  ]);
  const saved = new Set(person?.giftTitles.map((t) => t.toLowerCase()));
  const isSaved = (title: string) => saved.has(title.toLowerCase());

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wantlist" subtitle={name && `${name} sees this list, and you see theirs.`} back={{ href: "/people", label: "People" }} />

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Your wantlist</h2>
        {wishes.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {wishes.map((w) => (
              <WishRow key={w.id} id={w.id} wish={w} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">Nothing yet. Add what you&apos;d like to get.</p>
        )}
        <AddGiftForm wish />
        <p className="text-sm text-ink-muted">
          Records on your{" "}
          <Link href="/crates/vinyls?list=want" className="text-primary underline">
            vinyl wantlist
          </Link>{" "}
          are shared too.
        </p>
      </section>

      {name && (
        <section className="flex flex-col gap-3">
          <h2 className="section-title">{name}&apos;s wantlist</h2>
          {!theirs ? (
            <p className="text-sm text-ink-muted">
              Couldn&apos;t reach {name}&apos;s site.{" "}
              {/* A full reload, not <Link>: the router cache would serve the same failed page for a minute. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/people/wantlist" className="text-primary underline">
                Try again
              </a>
            </p>
          ) : theirs.wishes.length + theirs.vinyls.length === 0 ? (
            <p className="text-sm text-ink-muted">{name} hasn&apos;t added anything yet.</p>
          ) : (
            <>
              {!person && (
                <p className="text-sm text-ink-muted">
                  <Link href="/people/add" className="text-primary underline">
                    Add {name} to People
                  </Link>{" "}
                  to save gift ideas from this list.
                </p>
              )}
              {theirs.wishes.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {theirs.wishes.map((w, i) => (
                    <WishRow key={i} wish={w} giftTitle={w.title} saved={isSaved(w.title)} canSave={!!person} />
                  ))}
                </ul>
              )}
              {theirs.vinyls.length > 0 && (
                <>
                  <h3 className="text-sm font-medium text-ink-muted">Records</h3>
                  <ul className="flex flex-col gap-2">
                    {theirs.vinyls.map((v, i) => {
                      const title = `${v.artist} – ${v.title}`;
                      return (
                        <WishRow
                          key={i}
                          wish={{ title, price: v.price, link: null, note: v.year ? String(v.year) : null, cover: v.cover }}
                          giftTitle={title}
                          saved={isSaved(title)}
                          canSave={!!person}
                        />
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
