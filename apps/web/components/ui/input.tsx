"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { SmoothInput } from "./smooth-input";

/**
 * Input component with smooth animated caret (Skiper UI style).
 * Drop-in replacement — same API as a native <input>.
 */
function Input({
  className,
  type,
  ...props
}: React.ComponentPropsWithoutRef<"input">) {
  return <SmoothInput type={type} className={className} {...props} />;
}

/**
 * PlainInput — standard input without the smooth caret.
 * Use this for cases where the animated caret is not desired
 * (e.g., inside third-party form libraries that manage refs differently).
 */
function PlainInput({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow,opacity,background-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        "disabled:bg-foreground/[0.03] disabled:text-foreground/50 disabled:border-foreground/10",
        className,
      )}
      {...props}
    />
  );
}

export { Input, PlainInput };
