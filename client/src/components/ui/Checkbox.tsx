import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Icon } from "./Icon";

export type CheckboxProps = JSX.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export const Checkbox: Component<CheckboxProps> = (props) => {
  const inputProps = omit(props, "label", "class");
  return (
    <label class="inline-flex cursor-pointer items-center gap-2 text-[0.85rem] text-ink">
      <input
        {...inputProps}
        class={["peer sr-only", props.class]}
        type="checkbox"
      />
      <span
        class="grid size-5 flex-none place-items-center rounded-sm border border-border-strong bg-transparent peer-checked:border-safe peer-checked:bg-safe peer-checked:[&>span]:opacity-100 peer-focus-visible:outline-[3px] peer-focus-visible:outline-accent/45 peer-focus-visible:outline-offset-2"
        aria-hidden="true"
      >
        <Icon
          class="text-[0.65rem] text-[#071b12] opacity-0"
          icon="check"
        />
      </span>
      <span>{props.label}</span>
    </label>
  );
};
