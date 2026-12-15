/**
 * Formulas on the study sheets, from the sheets' little markup
 * (lib/adventure/study.ts): x^2, x^{n+1}, a_1, a_{ij}, {a // b} for a
 * fraction, √{…} for a root over all of it, [[a, b; c, d]] for a matrix and
 * \{ \} for braces. A subscript and a superscript side by side (∫_a^b, Σ_{n=1}^∞)
 * stand one over the other. Drawn in HTML, so it stays sharp at any zoom.
 */
import type { ReactNode } from "react";

type Node = string | { sup: Node[] } | { sub: Node[] } | { both: [Node[], Node[]] } | { frac: [Node[], Node[]] } | { sqrt: Node[] } | { matrix: Node[][][] };

/** Splits a string at a separator, but not inside brackets of any kind. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "{" || ch === "[" || ch === "(") depth++;
    else if (ch === "}" || ch === "]" || ch === ")") depth--;
    else if (depth === 0 && s.startsWith(sep, i)) {
      out.push(s.slice(start, i));
      start = i + sep.length;
      i += sep.length - 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

/** Where the group starting at `open` (a "{") ends. */
function closing(s: string, open: number, a = "{", b = "}"): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "\\") {
      i++;
      continue;
    }
    if (s.startsWith(a, i)) depth++;
    else if (s.startsWith(b, i)) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return s.length;
}

/** A superscript's or subscript's content after ^ or _: a {group}, a number (with its sign), or one character. */
function script(s: string, at: number): [string, number] {
  if (s[at] === "{") {
    const end = closing(s, at);
    return [s.slice(at + 1, end), end + 1];
  }
  const num = /^[-−+]?\d+(\.\d+)?/.exec(s.slice(at));
  if (num) return [num[0], at + num[0].length];
  const ch = String.fromCodePoint(s.codePointAt(at) ?? 32);
  return [ch, at + ch.length];
}

export function parseFormula(s: string): Node[] {
  const out: Node[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push(text);
    text = "";
  };
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "\\" && i + 1 < s.length) {
      text += s[i + 1];
      i += 2;
    } else if ((ch === "^" || ch === "_") && i + 1 < s.length) {
      flush();
      const [inner, next] = script(s, i + 1);
      const node = parseFormula(inner);
      const prev = out[out.length - 1];
      // A subscript and a superscript together stand one over the other.
      if (ch === "^" && prev && typeof prev === "object" && "sub" in prev) out[out.length - 1] = { both: [node, prev.sub] };
      else if (ch === "_" && prev && typeof prev === "object" && "sup" in prev) out[out.length - 1] = { both: [prev.sup, node] };
      else out.push(ch === "^" ? { sup: node } : { sub: node });
      i = next;
    } else if (ch === "√" && s[i + 1] === "{") {
      flush();
      const end = closing(s, i + 1);
      out.push({ sqrt: parseFormula(s.slice(i + 2, end)) });
      i = end + 1;
    } else if (ch === "{") {
      flush();
      const end = closing(s, i);
      const inner = s.slice(i + 1, end);
      const parts = splitTop(inner, "//");
      if (parts.length === 2) out.push({ frac: [parseFormula(parts[0].trim()), parseFormula(parts[1].trim())] });
      else out.push(...parseFormula(inner));
      i = end + 1;
    } else if (ch === "[" && s[i + 1] === "[") {
      flush();
      const end = closing(s, i, "[[", "]]");
      const rows = splitTop(s.slice(i + 2, end), ";").map((r) => splitTop(r, ",").map((c) => parseFormula(c.trim())));
      out.push({ matrix: rows });
      i = end + 2;
    } else {
      text += ch;
      i++;
    }
  }
  flush();
  return out;
}

/** Arrows set in the sheet's own font: many serif fonts draw them tiny. */
function arrows(s: string): ReactNode {
  if (!/[→←↔⇌⇒⇔↑↓]/.test(s)) return s;
  return s.split(/([→←↔⇌⇒⇔↑↓])/).map((p, i) => (i % 2 ? <span key={i} className="fx-arrow">{p}</span> : p));
}

function render(nodes: Node[], key = ""): ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`;
    if (typeof n === "string") return <span key={k}>{arrows(n)}</span>;
    if ("sup" in n) return <sup key={k}>{render(n.sup, k)}</sup>;
    if ("sub" in n) return <sub key={k}>{render(n.sub, k)}</sub>;
    if ("both" in n)
      return (
        <span key={k} className="fx-scripts">
          <span>{render(n.both[0], k + "u")}</span>
          <span>{render(n.both[1], k + "d")}</span>
        </span>
      );
    if ("frac" in n)
      return (
        <span key={k} className="fx-frac">
          <span>{render(n.frac[0], k + "t")}</span>
          <span>{render(n.frac[1], k + "b")}</span>
        </span>
      );
    if ("sqrt" in n)
      return (
        <span key={k} className="fx-sqrt">
          √<span>{render(n.sqrt, k)}</span>
        </span>
      );
    return (
      <span key={k} className="fx-matrix" style={{ gridTemplateColumns: `repeat(${Math.max(...n.matrix.map((r) => r.length))}, auto)` }}>
        {n.matrix.flatMap((row, r) => row.map((cell, c) => <span key={`${k}-${r}-${c}`}>{render(cell, `${k}-${r}-${c}`)}</span>))}
      </span>
    );
  });
}

/** A formula, in the sheets' formula markup. */
export function Formula({ text, className = "" }: { text: string; className?: string }) {
  return <span className={`fx ${className}`}>{render(parseFormula(text))}</span>;
}

/** A line of text with ⟦formulas⟧ and **bold** in it. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(⟦[^⟧]+⟧|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("⟦") ? (
          <Formula key={i} text={p.slice(1, -1)} />
        ) : p.startsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
