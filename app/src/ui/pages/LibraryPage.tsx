import { useContent } from "../../content/store.ts";

/** M1: plain list of the live index. The full library (filters, preview) is M6. */
export function LibraryPage() {
  const snippets = useContent((s) => s.snippets);
  return (
    <section data-testid="page-library" className="py-6">
      <h1 className="mb-1 text-3xl text-text">library</h1>
      <p className="mb-6 text-sub" data-testid="snippet-count">
        {snippets.length} practice units
      </p>
      <ul className="divide-y divide-sub-alt">
        {snippets.map((s) => (
          <li
            key={s.id}
            data-testid={`snippet-${s.id}`}
            className="flex items-baseline justify-between py-2"
          >
            <span className="text-text">{s.title}</span>
            <span className="font-code text-xs text-sub">
              {s.kind} · {s.difficulty} · {s.id}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
