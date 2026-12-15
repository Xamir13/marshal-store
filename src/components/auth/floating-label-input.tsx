"use client";

import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FloatingLabelInputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "placeholder"
> & {
  id: string;
  label: string;
};

/**
 * Marshall's shared floating-label field.
 * The label stays inside an empty field and glides above the border on focus
 * or whenever the input contains a value.
 */
export function FloatingLabelInput({
  id,
  label,
  className,
  ...props
}: FloatingLabelInputProps) {
  return (
    <div className="marshall-floating-field">
      <Input
        {...props}
        id={id}
        placeholder=" "
        className={cn("marshall-floating-input", className)}
      />
      <label htmlFor={id} className="marshall-floating-label">
        {label}
      </label>
    </div>
  );
}
