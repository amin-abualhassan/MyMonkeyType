/**
 * Settings → questions (question track S2.3, S3, S7): new concepts a day,
 * auto-advance after a right answer, each type's weight when a review picks
 * a question, and the time thresholds the ratings use (Easy under "fast",
 * Hard over "slow"), plus solve from blank's.
 */
import {
  QUESTION_TYPES,
  type QuestionType,
} from "../../content/question-types.ts";
import { updateUser } from "../../data/store.ts";
import {
  QUESTIONS_KEY,
  type QuestionSettings,
} from "../../practice/concepts.ts";
import { useQuestionSettings } from "../questions/concept-cards.ts";
import { TYPE_LABELS } from "../questions/QuestionView.tsx";

function save(s: QuestionSettings) {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [QUESTIONS_KEY]: s },
  }));
}

const input =
  "w-20 rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

export function QuestionSettingsEditor() {
  const s = useQuestionSettings();
  const sec = (ms: number) => Math.round(ms / 1000);
  const setThreshold = (t: QuestionType, key: "fastMs" | "slowMs", v: number) =>
    save({
      ...s,
      thresholds: {
        ...s.thresholds,
        [t]: { ...s.thresholds[t], [key]: v * 1000 },
      },
    });
  return (
    <div
      className="space-y-4 text-sm text-text"
      data-testid="question-settings"
    >
      <label className="flex items-center gap-3">
        <span className="w-48">new concepts per day</span>
        <input
          type="number"
          min={0}
          max={200}
          className={input}
          data-testid="q-set-new"
          value={s.newConceptsPerDay}
          onChange={(e) =>
            save({
              ...s,
              newConceptsPerDay: Math.max(
                0,
                Math.min(200, Number(e.target.value) || 0),
              ),
            })
          }
        />
      </label>
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          className="mt-1"
          data-testid="q-set-auto"
          checked={s.autoAdvance}
          onChange={(e) => save({ ...s, autoAdvance: e.target.checked })}
        />
        <span>
          go to the next question after a right answer
          <span className="block text-xs text-sub">
            after a short pause; a wrong answer always waits for Enter
          </span>
        </span>
      </label>
      <div>
        <p className="mb-1 text-xs text-sub">
          per type: weight when a review picks a question, and the time to the
          first submission (seconds) under which a right answer rates Easy and
          over which it rates Hard
        </p>
        <table className="text-xs" data-testid="q-set-types">
          <thead className="text-sub">
            <tr>
              <th className="pr-3 text-left font-normal">type</th>
              <th className="pr-3 text-left font-normal">weight</th>
              <th className="pr-3 text-left font-normal">easy under</th>
              <th className="text-left font-normal">hard over</th>
            </tr>
          </thead>
          <tbody>
            {QUESTION_TYPES.map((t) => (
              <tr key={t}>
                <td className="pr-3 py-0.5">{TYPE_LABELS[t]}</td>
                <td className="pr-3">
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    className={input}
                    data-testid={`q-set-weight-${t}`}
                    value={s.typeWeights[t]}
                    onChange={(e) =>
                      save({
                        ...s,
                        typeWeights: {
                          ...s.typeWeights,
                          [t]: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                  />
                </td>
                <td className="pr-3">
                  <input
                    type="number"
                    min={0}
                    className={input}
                    value={sec(s.thresholds[t].fastMs)}
                    onChange={(e) =>
                      setThreshold(
                        t,
                        "fastMs",
                        Math.max(0, Number(e.target.value) || 0),
                      )
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    className={input}
                    value={sec(s.thresholds[t].slowMs)}
                    onChange={(e) =>
                      setThreshold(
                        t,
                        "slowMs",
                        Math.max(0, Number(e.target.value) || 0),
                      )
                    }
                  />
                </td>
              </tr>
            ))}
            <tr>
              <td className="pr-3 py-0.5">solve from blank</td>
              <td />
              <td className="pr-3">
                <input
                  type="number"
                  min={0}
                  className={input}
                  value={sec(s.solve.fastMs)}
                  onChange={(e) =>
                    save({
                      ...s,
                      solve: {
                        ...s.solve,
                        fastMs: Math.max(0, Number(e.target.value) || 0) * 1000,
                      },
                    })
                  }
                />
              </td>
              <td>
                <input
                  type="number"
                  min={0}
                  className={input}
                  value={sec(s.solve.slowMs)}
                  onChange={(e) =>
                    save({
                      ...s,
                      solve: {
                        ...s.solve,
                        slowMs: Math.max(0, Number(e.target.value) || 0) * 1000,
                      },
                    })
                  }
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
