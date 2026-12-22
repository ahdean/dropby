@AGENTS.md

# Health tab: rules for numbers

- Never change effect sizes, confidence intervals or any measure reported by a trial or paper: show the value, interval, interval level, direction, unit and precision exactly as reported. Obvious calculations that extend them (risk ratios from counts, standard errors from intervals, pooled estimates) are fine, but mark them as worked out, and never show them in place of the reported number.
- Don't make up numbers (prevalences, spreads, cut-offs) where a source exists; if an assumption is unavoidable, say so on screen.
- Record every change to methods, numbers or calculations, every derived number and every assumption in `docs/health-methods-log.md` (its tables: "Made-up numbers and large assumptions", "Change history").
- State estimates built with the tab's own methods stay hidden (`SHOW_STATE_ESTIMATES` in `src/lib/health/burden.ts`) until the user approves them.
