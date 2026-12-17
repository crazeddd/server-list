import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import Spinner from "./Spinner";

export type ButtonVariant =
  "primary" | "secondary" | "tertiary" | "outline" | "danger" | "safe";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-0 bg-accent text-background enabled:hover:bg-accent-hover",
  secondary:
    "border border-border bg-surface text-ink-strong enabled:hover:border-border-strong enabled:hover:bg-surface",
  tertiary:
    "border border-transparent bg-ink-strong text-background enabled:hover:bg-ink",
  outline:
    "border border-border bg-transparent text-ink enabled:hover:border-border-strong enabled:hover:bg-surface",
  danger: "text-background border-0 bg-danger enabled:hover:bg-[#ff7474]",
  safe:
    "border-0 bg-safe text-[#071b12] enabled:hover:bg-[#5effad]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-6 px-3 text-[0.8rem]",
  md: "min-h-8 px-4 text-[0.85rem]",
  lg: "min-h-10 px-5 text-base",
};

export const Button: Component<ButtonProps> = (props) => {
  const buttonProps = omit(
    props,
    "class",
    "variant",
    "size",
    "loading",
    "children",
  );
  const variant = () => props.variant ?? "primary";
  const size = () => props.size ?? "md";
  return (
    <button
      {...buttonProps}
      class={[
        "inline-flex max-h-8 cursor-pointer items-center justify-center gap-2 rounded-sm py-1 font-display font-medium whitespace-nowrap outline-none transition-[background,border-color,color,transform] duration-[160ms] ease-[ease] active:enabled:translate-y-1 disabled:cursor-not-allowed focus-visible:outline-[3px] focus-visible:outline-accent/45 focus-visible:outline-offset-2",
        variantClasses[variant()],
        sizeClasses[size()],
        props.class,
      ]}
      disabled={props.loading || buttonProps.disabled}
      aria-busy={props.loading ? "true" : undefined}
    >
      {props.loading ? <Spinner /> : props.children}
    </button>
  );
};
