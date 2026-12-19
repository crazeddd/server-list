import {
  Show,
  createEffect,
  createUniqueId,
  omit,
  onCleanup,
  type Component,
  type ParentProps,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { Icon } from "./Icon";

export type ModalProps = ParentProps<{
  open: boolean;
  title: string;
  onClose: () => void;
  class?: string;
  closeOnOverlayClick?: boolean;
}>;

export const Modal: Component<ModalProps> = (props) => {
  const modalProps = omit(props,
    "open",
    "title",
    "onClose",
    "children",
    "class",
    "closeOnOverlayClick",
  );
  const titleId = createUniqueId();
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return;
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") props.onClose();
      };
      document.addEventListener("keydown", handleKeyDown);
      onCleanup(() => document.removeEventListener("keydown", handleKeyDown));
    },
  );
  return (
    <Show when={props.open}>
      <Portal>
        <div
          class="fixed inset-0 z-[1000] grid place-items-center bg-[rgba(0,0,0,0.65)] p-4"
          role="presentation"
          onClick={(event) => {
            if (
              event.target === event.currentTarget &&
              props.closeOnOverlayClick !== false
            )
              props.onClose();
          }}
        >
          <section
            {...modalProps}
            class={[
              "max-h-[calc(100svh_-_var(--spacing-6))] w-[min(100%,600px)] overflow-auto rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]",
              props.class,
            ]}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <header class="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
              <h2 class="text-[1.25rem]" id={titleId}>{props.title}</h2>
              <button
                class="cursor-pointer border-0 bg-transparent p-0 text-base leading-none text-ink-muted hover:text-ink-strong"
                type="button"
                aria-label="Close dialog"
                onClick={() => props.onClose()}
              >
                <Icon icon="xmark" size="lg" />
              </button>
            </header>
            <div class="flex flex-col gap-4 p-6">{props.children}</div>
          </section>
        </div>
      </Portal>
    </Show>
  );
};
