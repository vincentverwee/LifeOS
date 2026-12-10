import { redirect } from "next/navigation";
import { AcidEditor } from "@/components/crates/AcidEditor";
import { getCrates, getPattern } from "@/lib/data/crates";
import { ACID_LESSONS_BY_ID } from "@/lib/crates/acidLessons";
import { defaultPattern } from "@/lib/crates/acid";

export const metadata = { title: "303 editor" };

/**
 * `/crates/acid/new` (optionally `?lesson=`) gets a fresh id first, so the first save doesn't change the
 * page segment (that would remount the editor: music stops, undo and B are lost). An id with no saved
 * pattern opens as a new one; saving creates it under that id.
 */
export default async function AcidEditorPage({ params, searchParams }: PageProps<"/crates/acid/[id]">) {
  const [{ id }, { lesson: lessonId }] = await Promise.all([params, searchParams]);
  const lessonParam = typeof lessonId === "string" ? lessonId : undefined;
  if (id === "new") redirect(`/crates/acid/${crypto.randomUUID()}${lessonParam ? `?lesson=${encodeURIComponent(lessonParam)}` : ""}`);

  const [crates, pattern] = await Promise.all([getCrates(), getPattern(id)]);
  const crateList = crates.filter((c) => !c.isArchived).map(({ id, name }) => ({ id, name }));
  const lesson = ACID_LESSONS_BY_ID.get((pattern ? pattern.fromLesson : lessonParam) ?? "");
  const lessonProps = lesson ? { id: lesson.id, title: lesson.title, text: lesson.text, task: lesson.task } : null;

  if (!pattern) {
    return (
      <AcidEditor
        id={id}
        saved={false}
        initial={lesson?.preset ?? defaultPattern()}
        name={lesson ? lesson.title : "New pattern"}
        notes={null}
        crateId={null}
        crates={crateList}
        lesson={lessonProps}
      />
    );
  }

  return (
    <AcidEditor
      id={pattern.id}
      saved
      initial={pattern}
      name={pattern.name}
      notes={pattern.notes}
      crateId={pattern.crateId}
      crates={crateList}
      lesson={lessonProps}
    />
  );
}
