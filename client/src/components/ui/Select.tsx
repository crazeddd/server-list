import { For, createUniqueId, omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";

export type SelectOption = { label: string; value: string };
export type SelectProps = Omit<
  JSX.SelectHTMLAttributes<HTMLSelectElement>,
  "children"
> & { label: string; options: SelectOption[]; hint?: string; error?: string };

export const Select: Component<SelectProps> = (props) => {
  const selectProps = omit(
    props,
    "label",
    "options",
    "hint",
    "error",
    "id",
    "class",
  );
  const generatedId = createUniqueId();
  const selectId = () => props.id ?? `select-${generatedId}`;
  const messageId = () => `${selectId()}-message`;
  return (
    <label class="grid gap-2" for={selectId()}>
      <span class="text-[0.8rem] text-ink-strong">{props.label}</span>
      <select
        {...selectProps}
        id={selectId()}
        class={[
          "min-h-8 max-h-8 w-full rounded-md border border-border bg-surface px-3 py-2 text-[0.85rem] text-ink-strong transition-[border-color,box-shadow] duration-[160ms] ease-[ease] enabled:hover:border-border-strong focus-visible:border-border-strong focus-visible:outline-none",
          props.class,
        ]}
        aria-invalid={props.error ? "true" : undefined}
        aria-describedby={props.hint || props.error ? messageId() : undefined}
      >
        <For each={props.options} keyed>
          {(option) => <option value={option.value}>{option.label}</option>}
        </For>
      </select>
      {(props.hint || props.error) && (
        <p
          id={messageId()}
          class={[
            "m-0 text-[0.75rem] text-ink-muted",
            { "text-danger": !!props.error },
          ]}
        >
          {props.error ?? props.hint}
        </p>
      )}
    </label>
  );
};
