/**
 * A prompt as text with code (D2.2): fenced code blocks and inline
 * backticks render in the code font with the look's syntax colours. Plain
 * prompts (one paragraph, no backticks) render as before.
 */
import { Fragment, useEffect, useMemo, useState } from "react";
import { pythonTokenizerReady, tokenizePython } from "../../editor/theme.ts";
import { monacoTheme, tokenStyle } from "../../theme/monaco-theme.ts";
import { DEFAULT_PALETTE, getPalette } from "../../theme/palette.ts";
import { useEffectiveAppearance } from "../appearance.ts";
import { inlineSpans, promptParts } from "./prompt-parts.ts";

type Token = { text: string; type: string; style: React.CSSProperties };

/** Python code as lines of coloured tokens (the look's own Monaco rules). */
export function useHighlighted(code: string): Token[][] {
  const look = useEffectiveAppearance();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void pythonTokenizerReady().then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return useMemo(() => {
    const theme = monacoTheme(
      getPalette(look.theme) ?? getPalette(DEFAULT_PALETTE)!,
      look.syntax,
    );
    return tokenizePython(code).map((line) =>
      line.map((t) => ({ ...t, style: tokenStyle(theme, t.type) })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ready`: tokens change once the tokenizer exists
  }, [code, look.theme, look.syntax, ready]);
}

export function CodeBlock({
  code,
  testId,
  className = "",
}: {
  code: string;
  testId?: string;
  className?: string;
}) {
  const lines = useHighlighted(code);
  return (
    <pre
      className={`overflow-x-auto rounded bg-bg/70 px-3 py-2 font-code text-[13px] leading-5 ${className}`}
      data-testid={testId}
    >
      <code>
        {lines.map((line, i) => (
          <span key={i} className="block min-h-5">
            {line.map((t, j) => (
              <span key={j} data-token={t.type} style={t.style}>
                {t.text}
              </span>
            ))}
          </span>
        ))}
      </code>
    </pre>
  );
}

function InlineCode({ code }: { code: string }) {
  const [line] = useHighlighted(code);
  return (
    <code className="rounded bg-bg/70 px-1 font-code text-[0.95em]">
      {(line ?? []).map((t, j) => (
        <span key={j} style={t.style}>
          {t.text}
        </span>
      ))}
    </code>
  );
}

/**
 * One line of text with its `inline code` shown as code (a unit's notes,
 * which sit inside a sentence of their own: no paragraphs or blocks).
 */
export function InlineText({ text }: { text: string }) {
  const spans = useMemo(() => inlineSpans(text), [text]);
  return (
    <>
      {spans.map((s, j) =>
        s.code ? (
          <InlineCode key={j} code={s.text} />
        ) : (
          <Fragment key={j}>{s.text}</Fragment>
        ),
      )}
    </>
  );
}

/** A prompt with its code shown as code. */
export function PromptText({ text }: { text: string }) {
  const parts = useMemo(() => promptParts(text), [text]);
  return (
    <>
      {parts.map((p, i) =>
        p.kind === "code" ? (
          <CodeBlock
            key={i}
            code={p.text}
            testId="prompt-code"
            className="my-2"
          />
        ) : (
          <p key={i} className={i > 0 ? "mt-1" : undefined}>
            {p.spans.map((s, j) =>
              s.code ? (
                <InlineCode key={j} code={s.text} />
              ) : (
                <Fragment key={j}>{s.text}</Fragment>
              ),
            )}
          </p>
        ),
      )}
    </>
  );
}
