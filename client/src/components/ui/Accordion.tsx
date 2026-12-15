import {
  createSignal,
  Show,
  omit,
  type Component,
  type ParentProps,
} from "solid-js";
import { Icon } from "./Icon";

export type AccordionProps = ParentProps<{ class?: string }>;
export type AccordionItemProps = ParentProps<{
  title: string;
  defaultOpen?: boolean;
  disabled?: boolean;
}>;

export const Accordion: Component<AccordionProps> = (props) => {
  const accordionProps = omit(props, "class", "children");
  return (
    <div
      {...accordionProps}
      class={["flex flex-col", props.class]}
    >
      {props.children}
    </div>
  );
};

export const AccordionItem: Component<AccordionItemProps> = (props) => {
  const itemProps = omit(props, "title", "defaultOpen", "disabled", "children");
  const [open, setOpen] = createSignal(props.defaultOpen ?? false);
  return (
    <div {...itemProps} class="border-b border-border">
      <button
        class="flex min-h-[3.25rem] w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent py-3 text-left text-ink-strong enabled:hover:text-ink-muted disabled:cursor-not-allowed disabled:opacity-50"
        type="button"
        aria-expanded={open() ? "true" : "false"}
        disabled={props.disabled}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <span>{props.title}</span>
        <Icon
          class="text-ink-muted"
          icon={open() ? "chevron-up" : "chevron-down"}
        />
      </button>
      <Show when={open()}>
        <div class="flex flex-col gap-4 pb-4 text-ink-muted">
          {props.children}
        </div>
      </Show>
    </div>
  );
};
