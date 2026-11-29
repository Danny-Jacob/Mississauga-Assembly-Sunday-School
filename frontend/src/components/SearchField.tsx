import type { ComponentPropsWithoutRef } from "react";
import { Search } from "lucide-react";

type SearchFieldProps = Pick<
  ComponentPropsWithoutRef<"input">,
  "value" | "onChange" | "maxLength" | "placeholder"
> & { label: string };

export function SearchField({
  label,
  placeholder = label,
  ...inputProps
}: SearchFieldProps) {
  return (
    <label className="search">
      <span className="sr-only">{label}</span>
      <input type="search" placeholder={placeholder} {...inputProps} />
      <Search size={18} aria-hidden="true" />
    </label>
  );
}
