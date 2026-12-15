import { createUniqueId, omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";

export type TextareaProps = JSX.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export const Textarea: Component<TextareaProps> = (props) => {
  const textareaProps = omit(
    props,
    "label",
    "hint",
    "error",
    "id",
    "class",
  );
  const generatedId = createUniqueId();
  const textareaId = () => props.id ?? `textarea-${generatedId}`;
  const messageId = () => `${textareaId()}-message`;
  return (
    <label class="grid gap-2" for={textareaId()}>
      <span class="text-[0.8rem] text-ink-strong">{props.label}</span>
      <textarea
        {...textareaProps}
        id={textareaId()}
        class={[
          "min-h-24 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-[0.85rem] text-ink-strong transition-[border-color,box-shadow] duration-[160ms] ease-[ease] enabled:hover:border-border-strong focus-visible:border-border-strong focus-visible:outline-none",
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
