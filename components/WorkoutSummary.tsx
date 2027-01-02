import type { WorkoutDetail } from "@/lib/queries";
import { WorkoutActions } from "@/components/social/WorkoutActions";
import { Fold } from "@/components/Fold";
import { Card, Tag } from "@/components/ui";
import { formatShort, kg } from "@legymdary/shared";

/** A workout in two lines: what it was and how much. Every set, sharing and publishing are a tap further. */
export function WorkoutSummary({ workout }: { workout: WorkoutDetail }) {
  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  return (
    <Fold
      id={`workout-${workout.id}`}
      title={workout.name}
      summary={[formatShort(workout.date), ...(workout.finished ? [] : ["in progress"]), many(workout.exerciseCount, "exercise"), many(workout.totalSets, "set"), `${Math.round(workout.totalVolume).toLocaleString("en-US")} kg`].join(" · ")}
    >
      <Card>
        {workout.exercises.length > 0 && (
        <ul className="space-y-2.5">
          {workout.exercises.map((ex) => (
            <li key={ex.workoutExerciseId}>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{ex.name}</span>
                <Tag>{ex.muscleGroup}</Tag>
              </div>
              {ex.sets.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {ex.sets.map((s) => (
                    <span
                      key={s.id}
                      className={
                        s.isWarmup
                          ? "rounded-md border border-zinc-800 px-1.5 py-0.5 text-xs text-zinc-500"
                          : "rounded-md border border-zinc-700 bg-zinc-800/50 px-1.5 py-0.5 text-xs tabular-nums text-zinc-200"
                      }
                    >
                      {kg(s.weight)}×{s.reps}
                      {s.isWarmup && " ·w"}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-1 text-xs text-zinc-600">No sets logged</div>
              )}
            </li>
          ))}
        </ul>
        )}
        {workout.finished && workout.totalSets > 0 && <WorkoutActions workoutId={workout.id} name={workout.name} linked={!!workout.garminActivityId} />}
      </Card>
    </Fold>
  );
}
