import { useState } from "react";
import { useContent } from "../../content/store.ts";

/**
 * Dismissible list of content files that failed to parse. Dismissal lasts
 * until the set of problems changes.
 */
export function ContentProblems() {
  const problems = useContent((s) => s.problems);
  const signature = JSON.stringify(problems);
  const [dismissed, setDismissed] = useState<string | null>(null);
  if (problems.length === 0 || dismissed === signature) return null;
  return (
    <aside
      data-testid="content-problems"
      className="mb-6 rounded-lg border border-error/40 bg-sub-alt p-4 text-sm"
    >
      <div className="mb-2 flex items-center justify-between">
        <strong className="text-error">
          content problems ({problems.length})
        </strong>
        <button
          type="button"
          className="text-sub hover:text-text"
          onClick={() => setDismissed(signature)}
          data-testid="content-problems-dismiss"
        >
          dismiss
        </button>
      </div>
      <ul className="space-y-1 font-code text-xs">
        {problems.map((p, i) => (
          <li key={`${p.file}:${p.line}:${i}`}>
            <span className="text-main">
              content/{p.file}:{p.line}
            </span>{" "}
            <span className="text-text">{p.message}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
