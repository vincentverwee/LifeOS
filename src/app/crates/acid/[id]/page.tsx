import { notFound } from "next/navigation";
import { AcidEditor } from "@/components/crates/AcidEditor";
import { getCrates, getPattern } from "@/lib/data/crates";
import { ACID_LESSONS_BY_ID } from "@/lib/crates/acidLessons";
import { defaultPattern } from "@/lib/crates/acid";

export const metadata = { title: "303 editor" };

/** `/crates/acid/new` (optionally `?lesson=`) starts a pattern; any other id opens a saved one. */
export default async function AcidEditorPage({ params, searchParams }: PageProps<"/crates/acid/[id]">) {
  const [{ id }, { lesson: lessonId }] = await Promise.all([params, searchParams]);
  const crates = (await getCrates()).filter((c) => !c.isArchived).map(({ id, name }) => ({ id, name }));

  if (id === "new") {
    const lesson = typeof lessonId === "string" ? ACID_LESSONS_BY_ID.get(lessonId) : undefined;
    return (
      <AcidEditor
        id={null}
        initial={lesson?.preset ?? defaultPattern()}
        name={lesson ? lesson.title : "New pattern"}
        notes={null}
        crateId={null}
        crates={crates}
        lesson={lesson ? { id: lesson.id, title: lesson.title, text: lesson.text, task: lesson.task } : null}
      />
    );
  }

  const pattern = await getPattern(id);
  if (!pattern) notFound();
  const { name, notes, crateId, fromLesson } = pattern;
  const lesson = fromLesson ? ACID_LESSONS_BY_ID.get(fromLesson) : undefined;
  return (
    <AcidEditor
      id={pattern.id}
      initial={pattern}
      name={name}
      notes={notes}
      crateId={crateId}
      crates={crates}
      lesson={lesson ? { id: lesson.id, title: lesson.title, text: lesson.text, task: lesson.task } : null}
    />
  );
}
