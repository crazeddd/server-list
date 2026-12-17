import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { createFileRoute, Link } from "@tanstack/solid-router";
import { isServer } from "@solidjs/web";
import { For, Show, createSignal } from "solid-js";

import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { ServerTile } from "../../components/ServerTile";
import { currentUserQuery } from "../../lib/queries";
import { serverRegions } from "../../lib/regions";
import { listServers, removeServer, type Server } from "../../lib/servers";

type CategoryFilter = "" | "vanilla" | "modded";
type SoftwareFilter = "" | Server["minecraft_server_software"];

export const Route = createFileRoute("/discover/minecraft")({
  head: () => ({ meta: [{ title: "Minecraft server discovery" }] }),
  component: MinecraftDiscoveryPage,
});

function MinecraftDiscoveryPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = createSignal("");
  const [tag, setTag] = createSignal("");
  const [region, setRegion] = createSignal("");
  const [status, setStatus] = createSignal("");
  const [version, setVersion] = createSignal("");
  const [category, setCategory] = createSignal<CategoryFilter>("");
  const [software, setSoftware] = createSignal<SoftwareFilter>("");
  const currentUser = useQuery(currentUserQuery);
  const servers = useQuery(() => {
    const online = () =>
      status() === "online" ? true : status() === "offline" ? false : undefined;
    return {
      queryKey: [
        "servers",
        "minecraft_java",
        search(),
        tag(),
        region(),
        online(),
        version(),
        category(),
        software(),
      ],
      enabled: !isServer,
      queryFn: () =>
        listServers({
          game: "minecraft_java",
          q: search().trim() || undefined,
          tag: tag().trim() || undefined,
          region: region().trim() || undefined,
          online: online(),
          version: version().trim() || undefined,
          category: category() || undefined,
          software: software() || undefined,
        }),
    };
  });
  const deleteAction = useMutation(() => ({
    mutationFn: removeServer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["servers"] }),
  }));

  function clearFilters() {
    setSearch("");
    setTag("");
    setRegion("");
    setStatus("");
    setVersion("");
    setCategory("");
    setSoftware("");
  }

  const hasFilters = () =>
    !!(
      search().trim() ||
      tag().trim() ||
      region() ||
      status() ||
      version().trim() ||
      category() ||
      software()
    );

  return (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
      <header class="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div class="grid gap-3">
          <Link
            class="text-sm font-semibold text-ink-muted hover:underline"
            to="/discover"
          >
            {"<"}- All games
          </Link>

          <h1 class="text-4xl tracking-tight">Minecraft Java servers</h1>
        </div>
      </header>

      <section
        class="mb-8 grid gap-5 rounded-lg border border-border bg-surface p-5 sm:p-6"
        aria-label="Filter Minecraft servers"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="grid gap-1">
            <h2 class="text-lg font-semibold text-ink-strong">
              Search and filter
            </h2>
            <p class="text-sm text-ink-muted">
              Numeric versions match servers whose supported range includes that
              version.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasFilters()}
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        </div>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="sm:col-span-2">
            <Input
              label="Search"
              type="search"
              placeholder="Server name, address, or description"
              value={search()}
              onInput={(event) => setSearch(event.currentTarget.value)}
            />
          </div>
          <Input
            label="Minecraft version"
            placeholder="1.20.1"
            maxlength={40}
            value={version()}
            onInput={(event) => setVersion(event.currentTarget.value)}
          />
          <Select
            label="Category"
            value={category()}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "" || value === "vanilla" || value === "modded") {
                setCategory(value);
              }
            }}
            options={[
              { label: "Any category", value: "" },
              { label: "Vanilla", value: "vanilla" },
              { label: "Modded", value: "modded" },
            ]}
          />
          <Select
            label="Server software"
            value={software()}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "") {
                setSoftware("");
              } else if (isMinecraftSoftware(value)) {
                setSoftware(value);
              }
            }}
            options={[
              { label: "Any software", value: "" },
              { label: "Vanilla", value: "vanilla" },
              { label: "Fabric", value: "fabric" },
              { label: "Forge", value: "forge" },
              { label: "Quilt", value: "quilt" },
              { label: "NeoForge", value: "neoforge" },
              { label: "Other", value: "other" },
            ]}
          />
          <Input
            label="Tag"
            placeholder="survival"
            value={tag()}
            onInput={(event) => setTag(event.currentTarget.value)}
          />
          <Select
            label="Region"
            value={region()}
            onChange={(event) => setRegion(event.currentTarget.value)}
            options={[{ label: "Any region", value: "" }, ...serverRegions]}
          />
          <Select
            label="Status"
            value={status()}
            onChange={(event) => setStatus(event.currentTarget.value)}
            options={[
              { label: "Any status", value: "" },
              { label: "Online", value: "online" },
              { label: "Offline", value: "offline" },
            ]}
          />
        </div>
      </section>

      <Show when={servers.error}>
        <p
          class="mb-5 rounded-md border border-danger bg-danger-soft/55 p-3 text-danger"
          role="alert"
        >
          {servers.error?.message}
        </p>
      </Show>
      <Show when={deleteAction.error}>
        <p
          class="mb-5 rounded-md border border-danger bg-danger-soft/55 p-3 text-danger"
          role="alert"
        >
          {deleteAction.error?.message}
        </p>
      </Show>
      <Show when={servers.isPending}>
        <p class="py-12 text-center text-ink-muted" role="status">
          Loading servers…
        </p>
      </Show>
      <Show when={!servers.isPending && servers.data?.length === 0}>
        <Card class="grid justify-items-center gap-3 p-10 text-center">
          <h2 class="text-2xl">No servers found</h2>
          <p class="text-ink-muted">
            Try changing your filters, or be the first to list a server.
          </p>
          <Button type="button" variant="outline" onClick={clearFilters}>
            Clear filters
          </Button>
        </Card>
      </Show>
      <section
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Minecraft server listings"
      >
        <For each={servers.data}>
          {(server) => (
            <ServerTile
              server={server}
              isOwner={currentUser.data?.id === server.owner_id}
              canManage={
                currentUser.data?.id === server.owner_id ||
                currentUser.data?.role === "admin"
              }
              removePending={deleteAction.isPending}
              onTagSelect={setTag}
              onRemove={() => {
                if (window.confirm(`Remove "${server.name}" from the list?`)) {
                  deleteAction.mutate(server.id);
                }
              }}
            />
          )}
        </For>
      </section>
    </main>
  );
}

function isMinecraftSoftware(
  value: string,
): value is Server["minecraft_server_software"] {
  return ["vanilla", "fabric", "forge", "quilt", "neoforge", "other"].includes(
    value,
  );
}
