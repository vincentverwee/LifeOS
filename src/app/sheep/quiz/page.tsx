import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Quiz } from "@/components/breeds/Quiz";
import { BREEDS } from "@/lib/breeds/breeds";
import { getQuiz } from "@/lib/data/breeds";
import { getTodayKey } from "@/lib/today";
import { THEME } from "@/lib/theme";

export const metadata = { title: "Breed quiz" };

export default async function QuizPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const { queue, known } = await getQuiz(await getTodayKey());
  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/sheep", label: "Sheep" }} title="Breed quiz" subtitle={`You know ${known} of ${BREEDS.length} breeds`} />
      <Quiz queue={queue} />
    </div>
  );
}
