import type { ButtonHTMLAttributes, ReactNode } from "react";

interface AegisButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "primary" | "quiet" | "cyan" | "danger";
  children: ReactNode;
}

const buttonTones = {
  primary: "border-blue-300/25 bg-blue-600 text-white hover:bg-blue-500",
  quiet: "border-white/10 bg-slate-950/45 text-slate-100 hover:border-blue-300/25",
  cyan: "border-cyan-300/24 bg-cyan-400/10 text-cyan-100 hover:border-cyan-200/40",
  danger: "border-red-400/25 bg-red-500/12 text-red-200 hover:bg-red-500/18"
};

export function AegisButton({ tone = "quiet", className = "", children, ...props }: AegisButtonProps) {
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition ${buttonTones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AegisStatusPill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-[#A9B4C3]">
      {children}
    </span>
  );
}
