import { HEALTH_SHEETS } from "@/lib/health/study-sheets";

/** Links to the Health study sheets (the methods behind the numbers), each opening in a new tab. */
export function SheetLinks({ ids, label = "📚 Study sheets:" }: { ids?: string[]; label?: string }) {
  const sheets = ids ? HEALTH_SHEETS.filter((s) => ids.includes(s.id)) : HEALTH_SHEETS;
  return (
    <p className="text-[13px] text-ink-dim">
      {label}{" "}
      {sheets.map((s, i) => (
        <span key={s.id}>
          {i > 0 && " · "}
          <a href={`/study/${s.id}`} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-ink underline decoration-dotted">
            {s.emoji} {s.title}
          </a>
        </span>
      ))}
    </p>
  );
}
