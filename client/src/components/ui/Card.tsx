import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";

export type CardProps = JSX.HTMLAttributes<HTMLDivElement>;
export const Card: Component<CardProps> = (props) => {
  const cardProps = omit(props, "class", "children");
  return (
    <div
      {...cardProps}
      class={[
        "rounded-lg border border-border bg-surface",
        props.class,
      ]}
    >
      {props.children}
    </div>
  );
};
