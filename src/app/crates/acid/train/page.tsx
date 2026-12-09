import { PageHeader } from "@/components/ui/PageHeader";
import { EarTrainer } from "@/components/crates/EarTrainer";
import { getTrainingRounds } from "@/lib/data/crates";
import { getTodayKey } from "@/lib/today";
import { MAX_LEVEL, unlockedLevel, type TrainingMode } from "@/lib/crates/training";

export const metadata = { title: "Ear training" };

export default async function TrainPage({ searchParams }: PageProps<"/crates/acid/train">) {
  const sp = await searchParams;
  const mode: TrainingMode = sp.mode === "sound" ? "sound" : "notes";
  const [rounds, todayKey] = await Promise.all([getTrainingRounds(), getTodayKey()]);
  const unlocked = unlockedLevel(rounds, mode);
  const asked = Number(sp.level);
  const level = Number.isInteger(asked) && asked >= 1 && asked <= Math.min(unlocked, MAX_LEVEL[mode]) ? asked : unlocked;
  const trainer = <EarTrainer key={`${mode}-${level}`} mode={mode} level={level} unlocked={unlocked} seed={Number(todayKey.replaceAll("-", "")) + rounds.length} />;

  if (mode === "notes") return trainer;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ear training · Sound" subtitle="Listen to the filter and guess each knob" back={{ href: "/crates/acid", label: "303" }} />
      {trainer}
    </div>
  );
}
