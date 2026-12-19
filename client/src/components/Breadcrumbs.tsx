import { For, Show } from "solid-js";

import { Icon } from "./ui/Icon";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs(props: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb">
      <ol class="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <For each={props.items}>
          {(item, index) => {
            const isCurrent = () => index() === props.items.length - 1;

            return (
              <li class="inline-flex items-center gap-2">
                <Show when={index() > 0}>
                  <Icon class="text-xs" icon="chevron-right" />
                </Show>
                <Show
                  when={!isCurrent() && item.href}
                  fallback={
                    <span
                      class={isCurrent() ? "font-semibold text-ink-strong" : undefined}
                      aria-current={isCurrent() ? "page" : undefined}
                    >
                      {item.label}
                    </span>
                  }
                >
                  <a class="hover:text-accent hover:underline" href={item.href}>
                    {item.label}
                  </a>
                </Show>
              </li>
            );
          }}
        </For>
      </ol>
    </nav>
  );
}