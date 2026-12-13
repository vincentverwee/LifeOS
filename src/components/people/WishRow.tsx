"use client";

import { useActionState, useState } from "react";
import { addPartnerGift, deleteWish, updateWish, type PeopleFormState } from "@/lib/actions/people";
import { keepInput } from "@/components/people/keepInput";
import { useQuickAction } from "@/components/people/useQuickAction";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { formatCurrency } from "@/lib/format";

type Wish = { title: string; price: number | null; link: string | null; note: string | null; cover?: string | null };

/** Edit one of your own wishes in place. */
function WishEditForm({ id, wish, onDone }: { id: string; wish: Wish; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(async (prev: PeopleFormState, formData: FormData) => {
    const result = await updateWish(prev, formData);
    if (result?.ok) onDone();
    return result;
  }, null);

  return (
    <form onSubmit={keepInput(formAction)} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="title" type="text" required maxLength={200} autoComplete="off" aria-label="Item" defaultValue={wish.title} className="field" />
      <div className="flex gap-2">
        <input
          name="price"
          type="text"
          inputMode="decimal"
          aria-label="Price (optional)"
          placeholder="Price"
          defaultValue={wish.price ?? ""}
          className="field w-28 shrink-0"
        />
        <input
          name="note"
          type="text"
          maxLength={200}
          aria-label="Note (optional)"
          placeholder="Size, colour…"
          defaultValue={wish.note ?? ""}
          className="field min-w-0 flex-1"
        />
      </div>
      <input name="link" type="url" maxLength={2000} aria-label="Link (optional)" placeholder="https://…" defaultValue={wish.link ?? ""} className="field" />
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}

/**
 * One wantlist row. Yours (`id`) can be edited and deleted; the partner's (`giftTitle`) can be copied into
 * your gift ideas for them (`saved` once it's there, `canSave` false while they aren't in People).
 */
export function WishRow({
  wish,
  id,
  giftTitle,
  saved = false,
  canSave = false,
}: {
  wish: Wish;
  id?: string;
  giftTitle?: string;
  saved?: boolean;
  canSave?: boolean;
}) {
  const { pending, run, error } = useQuickAction();
  const [editing, setEditing] = useState(false);
  const details = [wish.price !== null ? formatCurrency(wish.price) : null, wish.note].filter(Boolean);

  if (editing && id) {
    return (
      <li className="rounded-2xl border border-primary bg-surface p-3">
        <WishEditForm id={id} wish={wish} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className={`flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3 ${pending ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-3">
        {wish.cover && (
          // eslint-disable-next-line @next/next/no-img-element -- a Discogs cover from the other site
          <img src={wish.cover} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 shrink-0 rounded object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <p className="leading-snug font-medium break-words text-foreground">{wish.title}</p>
          {(details.length > 0 || wish.link) && (
            <p className="mt-0.5 text-sm text-ink-muted">
              {details.join(" · ")}
              {wish.link && (
                <>
                  {details.length > 0 && " · "}
                  <a href={wish.link} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    Link
                  </a>
                </>
              )}
            </p>
          )}
        </div>
        {id && (
          <span className="flex shrink-0 gap-1">
            <button type="button" disabled={pending} onClick={() => setEditing(true)} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
              Edit
            </button>
            <ConfirmButton quiet disabled={pending} onConfirm={() => run(() => deleteWish(id))} className="inline-flex min-h-11 px-3 text-sm">
              Delete
            </ConfirmButton>
          </span>
        )}
      </div>
      {giftTitle &&
        (saved ? (
          <p className="text-sm text-ink-muted">In your gift ideas ✓</p>
        ) : (
          canSave && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => addPartnerGift({ title: giftTitle, price: wish.price, link: wish.link }))}
              className="btn btn-outline inline-flex min-h-11 self-start px-4 text-sm"
            >
              + Gift idea
            </button>
          )
        ))}
      {error && <p className="text-sm text-critical">{error}</p>}
    </li>
  );
}
