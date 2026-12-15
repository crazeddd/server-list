import {
  createSignal,
  For,
  type Component,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { Icon } from "./Icon";

export type CarouselProps = {
  items: JSX.Element[];
  ariaLabel?: string;
  class?: string;
  loop?: boolean;
};

export const Carousel: Component<CarouselProps> = (props) => {
  const [index, setIndex] = createSignal(0);
  const lastIndex = () => Math.max(props.items.length - 1, 0);
  const previous = () =>
    setIndex((value) =>
      value === 0 ? (props.loop ? lastIndex() : 0) : value - 1,
    );
  const next = () =>
    setIndex((value) =>
      value === lastIndex() ? (props.loop ? 0 : value) : value + 1,
    );
  return (
    <div
      class={["relative h-full w-full", props.class]}
      aria-label={props.ariaLabel ?? "Carousel"}
    >
      <div class="w-full overflow-hidden">
        <For each={props.items}>
          {(item, itemIndex) => (
            <div class="min-h-32 w-full" hidden={itemIndex() !== index()}>
              {item}
            </div>
          )}
        </For>
      </div>
      <div class="mt-3 flex w-full items-center justify-center gap-3 text-[0.8rem] text-ink-muted">
        <button
          type="button"
          class="inline-flex h-8 min-w-8 cursor-pointer items-center rounded-md border border-border bg-surface p-2 text-ink disabled:cursor-not-allowed disabled:opacity-[0.45]"
          onClick={previous}
          disabled={!props.loop && index() === 0}
          aria-label="Previous slide"
        >
          <Icon icon="chevron-left" />
        </button>
        <span class="inline-flex max-h-8 items-center gap-2 rounded-md border border-border bg-surface p-2 text-ink-muted">
          {index() + 1} / {props.items.length}
        </span>
        <button
          type="button"
          class="inline-flex h-8 min-w-8 cursor-pointer items-center rounded-md border border-border bg-surface p-2 text-ink disabled:cursor-not-allowed disabled:opacity-[0.45]"
          onClick={next}
          disabled={!props.loop && index() === lastIndex()}
          aria-label="Next slide"
        >
          <Icon icon="chevron-right" />
        </button>
      </div>
    </div>
  );
};
