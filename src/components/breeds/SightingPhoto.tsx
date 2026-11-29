"use client";

import { useState, useTransition } from "react";
import { PhotoField } from "@/components/images/PhotoField";
import { NoPhoto } from "@/components/breeds/SightingForm";
import { setSightingPhoto } from "@/lib/actions/breeds";
import { sightingPhotoUrl } from "@/lib/breeds/breeds";

/** One sighting's photo in the list: a thumbnail (tap = full size) and Add / Change, which opens PhotoField inline. */
export function SightingPhoto({ id, photoId, name }: { id: string; photoId: string | null; name: string }) {
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [removed, setRemoved] = useState(false);
  const [shrinking, setShrinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function close() {
    setEditing(false);
    setPhoto(null);
    setRemoved(false);
    setError(null);
  }

  function save() {
    const formData = new FormData();
    formData.set("id", id);
    if (photo) formData.set("photo", new File([photo], "sighting", { type: photo.type }));
    else if (removed) formData.set("remove", "1");
    else return close();
    start(async () => {
      try {
        const result = await setSightingPhoto(formData);
        if (result.ok) close();
        else setError(result.error);
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  if (editing) {
    return (
      <div className="flex w-full flex-col gap-2">
        <PhotoField
          label="Your photo"
          hasExisting={Boolean(photoId)}
          existing={
            // eslint-disable-next-line @next/next/no-img-element -- your own photo, already small
            photoId && <img src={sightingPhotoUrl(photoId)} alt={name} className="h-full w-full object-cover" />
          }
          empty={<NoPhoto />}
          onChange={(next, gone) => {
            setPhoto(next);
            setRemoved(gone);
          }}
          onShrinking={setShrinking}
          className="h-24 w-24"
        />
        {error && <p className="text-sm text-critical">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={save} disabled={pending || shrinking} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
            {pending ? "Saving…" : "Save photo"}
          </button>
          <button type="button" onClick={close} disabled={pending} className="btn btn-ghost inline-flex min-h-11 px-4 text-sm">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {photoId && (
        <a href={sightingPhotoUrl(photoId)} target="_blank" rel="noreferrer" className="block h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element -- your own photo, already small */}
          <img src={sightingPhotoUrl(photoId)} alt={`Your photo: ${name}`} loading="lazy" className="h-full w-full object-cover" />
        </a>
      )}
      <button type="button" onClick={() => setEditing(true)} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
        {photoId ? "Change photo" : "Add photo"}
      </button>
    </div>
  );
}
