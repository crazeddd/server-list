import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import {
  faArrowLeft,
  faArrowRight,
  faArrowUpRightFromSquare,
  faCheck,
  faChevronDown,
  faChevronUp,
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faCircleExclamation,
  faCircleInfo,
  faXmark,
  faPlus,
  faCopy,
} from "@fortawesome/free-solid-svg-icons";
import { For, type Component } from "solid-js";

export type IconName =
  | "arrow-left"
  | "arrow-right"
  | "arrow-up-right-from-square"
  | "check"
  | "chevron-down"
  | "chevron-up"
  | "chevron-left"
  | "chevron-right"
  | "xmark"
  | "circle-exclamation"
  | "circle-check"
  | "circle-info"
  | "plus"
  | "copy";

const icons: Record<IconName, IconDefinition> = {
  "arrow-left": faArrowLeft,
  "arrow-right": faArrowRight,
  "arrow-up-right-from-square": faArrowUpRightFromSquare,
  check: faCheck,
  "chevron-down": faChevronDown,
  "chevron-up": faChevronUp,
  "chevron-left": faChevronLeft,
  "chevron-right": faChevronRight,
  xmark: faXmark,
  "circle-exclamation": faCircleExclamation,
  "circle-check": faCircleCheck,
  "plus": faPlus,
  "circle-info": faCircleInfo,
  copy: faCopy,
};

export type IconProps = {
  icon: IconName;
  label?: string;
  size?: "xs" | "sm" | "lg" | "xl";
  class?: string;
  color?: string;
  variant?: "primary" | "secondary" | "tertiary";
};

export const Icon: Component<IconProps> = (props) => {
  const paths = () => {
    const iconPath = icons[props.icon].icon[4];
    return Array.isArray(iconPath) ? iconPath : [iconPath];
  };

  return (
    <span
      class={["inline-flex items-center justify-center leading-none", props.class, props.variant]}
      style={{ color: props.color }}
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${icons[props.icon].icon[0]} ${icons[props.icon].icon[1]}`}
        class={["svg-inline--fa", props.size && `fa-${props.size}`, props.variant]}
      >
        <For each={paths()} keyed>
          {(path) => <path d={path} fill="currentColor" />}
        </For>
      </svg>
    </span>
  );
};
