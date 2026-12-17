import { Link } from "@tanstack/solid-router";
import { For, Show, createSignal, onCleanup } from "solid-js";

import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Icon } from "./ui/Icon";
import type { Server } from "../lib/servers";

const defaultPorts: Record<string, number> = {
  minecraft_java: 25565,
};

interface ServerTileProps {
  server: Server;
  isOwner: boolean;
  canManage: boolean;
  removePending: boolean;
  onTagSelect: (tag: string) => void;
  onRemove: () => void;
}

export function ServerTile(props: ServerTileProps) {
  const [copyState, setCopyState] = createSignal<"idle" | "copied" | "error">("idle");
  let copyResetTimer: ReturnType<typeof setTimeout> | undefined;
  const serverAddress = () =>
    `${props.server.network}${props.server.port !== defaultPorts[props.server.game] ? `:${props.server.port}` : ""}`;

  function clearCopyResetTimer() {
    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
      copyResetTimer = undefined;
    }
  }

  onCleanup(clearCopyResetTimer);

  async function copyServerAddress() {
    clearCopyResetTimer();
    setCopyState("idle");
    try {
      await navigator.clipboard.writeText(serverAddress());
      setCopyState("copied");
      copyResetTimer = setTimeout(() => {
        setCopyState("idle");
        copyResetTimer = undefined;
      }, 5000);
    } catch {
      setCopyState("error");
    }
  }

  return (
    <Card class="flex flex-col overflow-hidden">
      <Show when={props.server.banner_url}>
        <img
          class="block aspect-[3/1] w-full object-cover"
          src={props.server.banner_url}
          alt={`${props.server.name} banner`}
          loading="lazy"
        />
      </Show>
      <div class="flex flex-col gap-5 p-5">
        <div class="flex items-start justify-between gap-3">
          <div class="grid gap-1">
            <h2 class="text-xl font-semibold">
              <Link
                class="hover:text-accent"
                to="/servers/$serverId"
                params={{ serverId: props.server.id }}
              >
                {props.server.name}
              </Link>
            </h2>
            <button
              type="button"
              class="inline-flex max-w-full items-center gap-2 text-left font-mono text-sm text-ink-muted transition-colors hover:text-ink-strong"
              aria-label={
                copyState() === "copied"
                  ? "Server address copied"
                  : `Copy server address ${serverAddress()}`
              }
              title="Copy server address"
              onClick={copyServerAddress}
            >
              <span class="break-all">{serverAddress()}</span>
              <Icon
                class="shrink-0"
                icon={copyState() === "copied" ? "check" : "copy"}
              />
            </button>
            <Show when={copyState() === "error"}>
              <span class="text-xs text-danger" role="alert">
                Could not copy server address.
              </span>
            </Show>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <Badge
              variant="outline"
            >
              {props.server.status === "pending"
                ? "Checking"
                : props.server.online ? (
                    <div class="flex items-center gap-2">
                      <div class="w-2 h-2 bg-safe rounded-full"/>
                      <span>
                        {" "}{props.server.players_online} / {props.server.players_max}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div class="w-2 h-2 bg-danger rounded-full"/>
                      <span>
                        {" "}Offline
                      </span>
                    </>
                  )}
            </Badge>
          </div>
        </div>

        <p class="line-clamp-3 min-h-12 whitespace-pre-line text-sm text-ink-muted">
          {props.server.description || "No description provided."}
        </p>

        <div class="flex flex-wrap gap-2 text-sm">
          <Badge variant="outline">
            {props.server.region || "Region not set"}
          </Badge>
          <Badge variant="outline">
            {props.server.minecraft_version_min + " - " + props.server.minecraft_version_max || "Version not set"}
          </Badge>
          <Badge variant="outline">
            {props.server.minecraft_server_software || "Software not set"}
          </Badge>
          <Badge variant="outline">
            {props.server.minecraft_server_category || "Category not set"}
          </Badge>
        </div>

        <div class="flex flex-wrap gap-2">
          <For each={props.server.tags}>
            {(serverTag) => (
              <button
                type="button"
                class="bg-surface-accent rounded-pill px-2 py-1 text-xs text-ink-muted hover:border-accent hover:text-ink-strong uppercase transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/45 focus-visible:outline-offset-2"
                onClick={() => props.onTagSelect(serverTag)}
              >
                {serverTag}
              </button>
            )}
          </For>
        </div>

        <div class="mt-auto border-t border-border pt-4">
          <p class="text-xs text-ink-faint">
            {props.server.last_checked_at
              ? `Last checked ${new Date(props.server.last_checked_at).toLocaleString()}`
              : "Waiting for first status check"}
          </p>
          <Show when={props.canManage}>
            <div class="mt-3 flex gap-2">
              <Show when={props.isOwner}>
                <Link
                  class="inline-flex min-h-8 items-center rounded-sm border border-border px-3 text-sm hover:bg-surface-muted"
                  to="/servers/$serverId/edit"
                  params={{ serverId: props.server.id }}
                >
                  Edit
                </Link>
              </Show>
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={props.removePending}
                onClick={props.onRemove}
              >
                Remove
              </Button>
            </div>
          </Show>
        </div>
      </div>
    </Card>
  );
}
