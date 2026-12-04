import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import Spinner from "./Spinner";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "danger" | "safe";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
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
        "ui-button",
        `ui-button--${variant()}`,
        `ui-button--${size()}`,
        props.class,
      ]}
      disabled={props.loading || buttonProps.disabled}
      aria-busy={props.loading ? "true" : undefined}
    >
      {props.loading ? <Spinner /> : props.children}
    </button>
  );
};
