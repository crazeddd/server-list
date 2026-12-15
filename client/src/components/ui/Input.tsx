import { createUniqueId, omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";

export type InputProps = JSX.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export const Input: Component<InputProps> = (props) => {
  const inputProps = omit(props, "label", "hint", "error", "id", "class");
  const generatedId = createUniqueId();
  const inputId = () => props.id ?? `input-${generatedId}`;
  const messageId = () => `${inputId()}-message`;
  return (
    <label class="grid gap-2" for={inputId()}>
      <span class="text-[0.8rem] text-ink-strong">{props.label}</span>
      <input
        {...inputProps}
        id={inputId()}
        class={[
          "min-h-8 max-h-8 w-full rounded-md border border-border bg-transparent px-3 py-1 text-[0.85rem] text-ink-strong transition-[border-color,box-shadow] duration-[160ms] ease-[ease] placeholder:text-ink-faint enabled:hover:border-border-strong focus-visible:border-border-strong focus-visible:outline-none aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-[0.65]",
          props.class,
        ]}
        aria-invalid={props.error ? "true" : undefined}
        aria-describedby={props.hint || props.error ? messageId() : undefined}
      />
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
