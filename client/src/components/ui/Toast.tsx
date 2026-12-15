import { Show, omit, type Component, type ParentProps } from "solid-js";
import { Icon } from "./Icon";

export type ToastVariant = "default" | "danger" | "safe";
export type ToastProps = ParentProps<{
  variant?: ToastVariant;
  title?: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  class?: string;
}>;

const titleClasses: Record<ToastVariant, string> = {
  default: "text-ink-strong",
  danger: "text-danger",
  safe: "text-safe",
};

export const Toast: Component<ToastProps> = (props) => {
  const toastProps = omit(
    props,
    "children",
    "class",
    "variant",
    "title",
    "dismissible",
    "onDismiss",
  );
  const variant = () => props.variant ?? "default";
  return (
    <div
      {...toastProps}
      class={[
        "flex w-full max-w-[400px] gap-2 rounded-md border border-border bg-surface p-4 text-[0.9rem]",
        props.class,
      ]}
      role="status"
    >
      <div class="flex flex-1 gap-1">
        <div class="flex flex-1 flex-col gap-1">
          <Show when={props.title}>
            <div class="flex items-center justify-between gap-2">
              <div class={["flex items-center gap-1", titleClasses[variant()]]}>
                <Icon icon={variant() === "danger" ? "circle-exclamation" : variant() === "safe" ? "circle-check" : "circle-info"} />
                <strong>
                  {props.title}
                </strong>
              </div>
              <Show when={props.dismissible}>
                <button
                  class="m-0 cursor-pointer self-start border-0 bg-transparent p-0 text-base text-ink-muted hover:text-ink-strong"
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => props.onDismiss?.()}
                >
                  <Icon icon="xmark" />
                </button>
              </Show>
            </div>
          </Show>
          <div>{props.children}</div>
        </div>
      </div>
    </div>
  );
};
