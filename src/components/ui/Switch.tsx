"use client";

import type { ReactNode } from "react";

/** A two-position lever: "on" lights up. Used for yes/no settings. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={`flex min-h-[44px] items-center justify-between gap-4 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <span>
        <span className="block text-ink">{label}</span>
        {hint && <span className="block text-[17px] text-ink-faint">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="slot block h-7 w-14 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-locked" />
        <span
          className={`tile absolute top-[3px] h-[22px] w-6 transition-[left] duration-100 ${
            checked ? "tile-join left-[29px]" : "left-[3px]"
          }`}
          aria-hidden="true"
        />
      </span>
    </label>
  );
}

/** A row of mutually exclusive tiles, e.g. "One-off | Weekly". */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode; activeClass?: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`btn tile flex-1 ${active ? (option.activeClass ?? "tile-locked") : "tile-dark"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A lever between two choices, with both names on it ("Free | Event"): a tap
 * anywhere flips it. The lit half is the one chosen.
 */
export function Toggle<T extends string>({
  value,
  onChange,
  left,
  right,
  label,
  className = "",
}: {
  value: T;
  onChange: (value: T) => void;
  left: { value: T; label: ReactNode; activeClass: string };
  right: { value: T; label: ReactNode; activeClass: string };
  label: string;
  className?: string;
}) {
  const onRight = value === right.value;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={onRight}
      aria-label={`${label}: ${onRight ? "on" : "off"}`}
      onClick={() => onChange(onRight ? left.value : right.value)}
      className={`slot relative inline-grid h-10 w-[10rem] shrink-0 grid-cols-2 items-center p-[3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-locked ${className}`}
    >
      <span
        aria-hidden="true"
        className={`tile absolute inset-y-[3px] w-[calc(50%-3px)] transition-[left] duration-100 ${onRight ? `${right.activeClass} left-1/2` : `${left.activeClass} left-[3px]`}`}
      />
      {/* the chosen name sits on the lit half, in the tiles' own dark ink */}
      <span className={`relative text-center ${onRight ? "text-ink-faint" : "text-[color:var(--color-stone-ink)]"}`}>{left.label}</span>
      <span className={`relative text-center ${onRight ? "text-[color:var(--color-stone-ink)]" : "text-ink-faint"}`}>{right.label}</span>
    </button>
  );
}
