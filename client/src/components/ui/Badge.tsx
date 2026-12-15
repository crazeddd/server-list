import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";

export type BadgeVariant =
  "primary" | "secondary" | "outline" | "danger" | "safe";
export type BadgeProps = JSX.HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
};

const variantClasses: Record<BadgeVariant, string> = {
  primary: "bg-accent text-accent-contrast",
  secondary: "border border-border bg-surface",
  outline: "border border-border bg-transparent text-ink",
  danger: "bg-danger",
  safe: "bg-safe text-[#071b12]",
};

export const Badge: Component<BadgeProps> = (props) => {
  const badgeProps = omit(props, "class", "variant", "children");
  const variant = () => props.variant ?? "primary";
  return (
    <span
      {...badgeProps}
      class={[
        "inline-flex items-center justify-center gap-1 rounded-pill px-2 py-1 text-[0.75rem] leading-[1.2]",
        variantClasses[variant()],
        props.class,
      ]}
    >
      {props.children}
    </span>
  );
};
