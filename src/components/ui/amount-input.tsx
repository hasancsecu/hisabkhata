"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import {
  evaluateAmountToInputString,
  formatBDT,
  hasArithmeticOperators,
  parseAmountToMinor,
} from "@/lib/currency";
import { cn } from "@/lib/utils";

const CALCULATOR_OPS = [
  { label: "+", insert: "+" },
  { label: "−", insert: "-" },
  { label: "×", insert: "*" },
  { label: "÷", insert: "/" },
] as const;

export interface AmountInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange"
  > {
  value: string;
  onValueChange: (value: string) => void;
  showCurrencyPrefix?: boolean;
  useBengaliDigits?: boolean;
}

export function AmountInput({
  value,
  onValueChange,
  showCurrencyPrefix = false,
  useBengaliDigits = true,
  className,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: AmountInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [focused, setFocused] = React.useState(false);

  const hasExpr = hasArithmeticOperators(value);
  const evaluatedMinor = React.useMemo(
    () => (hasExpr ? parseAmountToMinor(value) : null),
    [hasExpr, value]
  );

  const applyEvaluation = React.useCallback(() => {
    if (!hasExpr) return false;
    const next = evaluateAmountToInputString(value);
    if (next === null) return false;
    onValueChange(next);
    return true;
  }, [hasExpr, value, onValueChange]);

  const insertOperator = (op: string) => {
    const el = inputRef.current;
    if (!el) {
      onValueChange(`${value}${op}`);
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const nextValue = `${before}${op}${after}`;
    onValueChange(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const nextPos = start + op.length;
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    if (next.includes("=")) {
      const stripped = next.replace(/=/g, "");
      const evaluated = evaluateAmountToInputString(stripped);
      if (evaluated !== null) {
        onValueChange(evaluated);
        return;
      }
      onValueChange(stripped);
      return;
    }
    onValueChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "=" && hasExpr) {
      e.preventDefault();
      applyEvaluation();
    } else if (e.key === "Enter" && hasExpr) {
      if (applyEvaluation()) {
        e.preventDefault();
      }
    }
    onKeyDown?.(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    if (hasExpr) {
      applyEvaluation();
    }
    onBlur?.(e);
  };

  const showBar = focused || hasExpr;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        {showCurrencyPrefix && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
            ৳
          </span>
        )}
        <Input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={cn(
            showCurrencyPrefix && "pl-9",
            hasExpr && evaluatedMinor !== null && "pr-24",
            className
          )}
          {...props}
        />
        {hasExpr && evaluatedMinor !== null && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
            = {formatBDT(evaluatedMinor, useBengaliDigits)}
          </span>
        )}
      </div>

      {showBar && (
        <div className="flex items-center gap-1.5">
          {CALCULATOR_OPS.map((op) => (
            <button
              key={op.insert}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertOperator(op.insert)}
              className="inline-flex h-7 min-w-[2.1rem] items-center justify-center rounded-lg border border-border bg-secondary/70 px-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary active:scale-95"
              aria-label={`হিসাব অপারেটর ${op.label}`}
            >
              {op.label}
            </button>
          ))}
          {hasExpr && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyEvaluation()}
              disabled={evaluatedMinor === null}
              className="ml-auto inline-flex h-7 items-center justify-center rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
              aria-label="হিসাব সম্পন্ন করুন"
            >
              = হিসাব
            </button>
          )}
        </div>
      )}
    </div>
  );
}
