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
    <label class="ui-input-field" for={inputId()}>
      <span class="ui-input-label">{props.label}</span>
      <input
        {...inputProps}
        id={inputId()}
        class={["ui-input", props.class]}
        aria-invalid={props.error ? "true" : undefined}
        aria-describedby={props.hint || props.error ? messageId() : undefined}
      />
      {(props.hint || props.error) && (
        <p
          id={messageId()}
          class={[
            "ui-input-message",
            { "ui-input-message--error": !!props.error },
          ]}
        >
          {props.error ?? props.hint}
        </p>
      )}
    </label>
  );
};
