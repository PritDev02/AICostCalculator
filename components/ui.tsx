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
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] border font-medium transition disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "h-8 px-2.5 text-xs",
        size === "md" && "h-10 px-3 text-sm",
        size === "icon" && "h-9 w-9 px-0",
        variant === "primary" &&
          "border-[#2563eb] bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
        variant === "secondary" &&
          "border-[var(--border)] bg-white text-[#111827] hover:bg-[#f3f5f9]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[#4b5563] hover:bg-[#f3f5f9]",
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
        "inline-flex min-h-6 items-center gap-1 rounded-[8px] border px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "border-[#e4e7ef] bg-[#f8fafc] text-[#4b5563]",
        tone === "blue" && "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
        tone === "green" && "border-[#bff0e8] bg-[#ecfdf9] text-[#047b6f]",
        tone === "amber" && "border-[#f1d3a4] bg-[#fff8e8] text-[#8b4c00]",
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
        "rounded-[10px] border border-[var(--border)] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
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
        className="h-2 w-full overflow-hidden rounded-full bg-[#e8edf5]"
        aria-label={label}
        role="meter"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-full",
            tone === "blue" && "bg-[#2563eb]",
            tone === "green" && "bg-[#0f9f8f]",
            tone === "amber" && "bg-[#f59e0b]"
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
