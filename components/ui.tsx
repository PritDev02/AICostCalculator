import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "secondary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
}) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] border font-medium shadow-sm transition duration-150 disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "h-8 px-2.5 text-xs",
        size === "md" && "h-10 px-3 text-sm",
        size === "icon" && "h-9 w-9 px-0",
        variant === "primary" &&
          "border-[#1a73e8] bg-[#1a73e8] text-white shadow-[0_8px_18px_rgba(26,115,232,0.22)] hover:border-[#1557b0] hover:bg-[#1557b0]",
        variant === "secondary" &&
          "border-[var(--border)] bg-white text-[#172033] hover:border-[#c7d2e0] hover:bg-[#f8fafc]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[#4b5563] shadow-none hover:bg-[#eef4ff] hover:text-[#172033]",
        variant === "danger" &&
          "border-[#f3c6c0] bg-[#fff5f4] text-[#b42318] hover:bg-[#ffe7e4]",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "blue" | "green" | "amber" | "red";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1 rounded-[8px] border px-2 py-0.5 text-xs font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]",
        tone === "neutral" && "border-[#dbe3ef] bg-[#f8fafc] text-[#4b5563]",
        tone === "blue" && "border-[#c5d7fb] bg-[#edf4ff] text-[#1557b0]",
        tone === "green" && "border-[#b7ebe0] bg-[#ecfdf9] text-[#05786b]",
        tone === "amber" && "border-[#f5d29b] bg-[#fff8e8] text-[#8b4c00]",
        tone === "red" && "border-[#f3c6c0] bg-[#fff5f4] text-[#b42318]",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function Panel({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "rounded-[8px] border border-[var(--border)] bg-white shadow-[var(--surface-shadow)]",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function Meter({
  value,
  tone = "blue",
  label
}: {
  value: number;
  tone?: "blue" | "green" | "amber";
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className="flex items-center gap-2">
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-[#e8edf5] shadow-inner"
        aria-label={label}
        role="meter"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-full",
            tone === "blue" && "bg-[#1a73e8]",
            tone === "green" && "bg-[#0b8f7d]",
            tone === "amber" && "bg-[#fbbc04]"
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-right text-xs font-medium tabular-nums text-[#4b5563]">
        {Math.round(clamped)}
      </span>
    </div>
  );
}
