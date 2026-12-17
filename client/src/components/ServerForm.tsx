import { useMutation, useQueryClient } from '@tanstack/solid-query';
import { useNavigate } from '@tanstack/solid-router';
import { createSignal, For, Show, untrack } from 'solid-js';

import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import type { Server, ServerInput } from '../lib/servers';
import { createServer, updateServer } from '../lib/servers';
import { serverRegions } from '../lib/regions';

export function ServerForm(props: { server?: Server }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [formError, setFormError] = createSignal('');
  const initialServer = untrack(() => props.server);
  const [links, setLinks] = createSignal(
    initialServer?.links.map((link, id) => ({ ...link, id })) ?? [],
  );
  const [galleryUrls, setGalleryUrls] = createSignal(
    initialServer?.gallery_urls.map((url, id) => ({ id, url })) ?? [],
  );
  const [serverCategory, setServerCategory] = createSignal(
    initialServer?.minecraft_server_category ?? 'vanilla',
  );
  const [serverSoftware, setServerSoftware] = createSignal(
    initialServer?.minecraft_server_software ?? 'vanilla',
  );
  let nextLinkId = initialServer?.links.length ?? 0;
  let nextGalleryId = initialServer?.gallery_urls.length ?? 0;
  const saveAction = useMutation(() => ({
    mutationFn: (input: ServerInput) =>
      props.server
        ? updateServer(props.server.id, input)
        : createServer(input),
    onSuccess: async (server) => {
      await queryClient.invalidateQueries({ queryKey: ['servers'] });
      await queryClient.invalidateQueries({ queryKey: ['server', server.id] });
      await navigate({
        to: '/servers/$serverId',
        params: { serverId: server.id },
      });
    },
  }));

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    setFormError('');
    const formData = new FormData(event.currentTarget);
    const rawPort = Number(formData.get('port'));
    if (!Number.isInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
      setFormError('Enter a port between 1 and 65535.');
      return;
    }

    const profileLinks = links()
      .map(({ label, url }) => ({ label: label.trim(), url: url.trim() }))
      .filter((link) => link.label || link.url);
    if (profileLinks.some((link) => !link.label || !link.url)) {
      setFormError('Enter both a label and URL for each server link.');
      return;
    }
    const versionMin = String(formData.get('minecraft_version_min') ?? '');
    const versionMax = String(formData.get('minecraft_version_max') ?? '');
    if (versionMax.trim() && !versionMin.trim()) {
      setFormError('Enter a starting version before the through version.');
      return;
    }

    saveAction.mutate({
      name: String(formData.get('name') ?? ''),
      network: String(formData.get('network') ?? ''),
      port: rawPort,
      description: String(formData.get('description') ?? ''),
      banner_url: String(formData.get('banner_url') ?? ''),
      links: profileLinks,
      gallery_urls: galleryUrls()
        .map(({ url }) => url.trim())
        .filter(Boolean),
      minecraft_version_min: versionMin,
      minecraft_version_max: versionMax,
      minecraft_server_category: serverCategory(),
      minecraft_server_software: serverSoftware(),
      region: String(formData.get('region') ?? ''),
      tags: String(formData.get('tags') ?? '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    });
  }

  return (
    <Card class="mx-auto grid w-full max-w-2xl gap-6 p-6 sm:p-8">
      <div class="grid gap-2">
        <h1 class="text-3xl tracking-tight">
          {props.server ? 'Edit your server' : 'List your Minecraft server'}
        </h1>
        <p class="text-ink-muted">
          We check Minecraft Java servers every 30 seconds for status, players, and response time.
          Listings become public after their first successful check.
        </p>
      </div>
      <Show when={formError() || saveAction.error}>
        <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-sm text-danger" role="alert">
          {formError() || saveAction.error?.message}
        </p>
      </Show>
      <form class="grid gap-5" onSubmit={submit}>
        <Input
          label="Server name"
          name="name"
          required
          minlength={2}
          maxlength={80}
          placeholder="Cozy SMP"
          value={props.server?.name ?? ''}
          disabled={saveAction.isPending}
        />
        <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <Input
            label="Address"
            name="network"
            required
            maxlength={253}
            placeholder="play.example.com"
            hint="Enter a hostname or IP address, without http://."
            value={props.server?.network ?? ''}
            disabled={saveAction.isPending}
          />
          <Input
            label="Port"
            name="port"
            type="number"
            min="1"
            max="65535"
            required
            value={String(props.server?.port ?? 25565)}
            disabled={saveAction.isPending}
          />
        </div>
        <Textarea
          label="Full description"
          name="description"
          maxlength={10000}
          placeholder="Tell players about your community, rules, and what makes your server special. Use a new paragraph for each section."
          value={props.server?.description ?? ''}
          disabled={saveAction.isPending}
        />
        <section class="grid gap-4 rounded-md border border-border p-4" aria-labelledby="minecraft-details-heading">
          <div class="grid gap-1">
            <h2 id="minecraft-details-heading" class="text-lg">Minecraft details</h2>
            <p class="text-sm text-ink-muted">Help players find servers that support their version and play style.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <Input
              label="Version from"
              name="minecraft_version_min"
              maxlength={40}
              placeholder="1.20.1"
              hint="Enter one version for a single-version server, or a starting version for a range."
              value={props.server?.minecraft_version_min ?? ''}
              disabled={saveAction.isPending}
            />
            <Input
              label="Through version (optional)"
              name="minecraft_version_max"
              maxlength={40}
              placeholder="1.21.4"
              hint="Leave blank if the server supports only the version above."
              value={props.server?.minecraft_version_max ?? ''}
              disabled={saveAction.isPending}
            />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <Select
              label="Server category"
              name="minecraft_server_category"
              options={[
                { label: 'Vanilla', value: 'vanilla' },
                { label: 'Modded', value: 'modded' },
              ]}
              value={serverCategory()}
              disabled={saveAction.isPending}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (value !== 'vanilla' && value !== 'modded') return;
                const category = value;
                setServerCategory(category);
                setServerSoftware(category === 'vanilla' ? 'vanilla' : 'fabric');
              }}
            />
            <Select
              label="Server software"
              options={
                serverCategory() === 'vanilla'
                  ? [{ label: 'Vanilla', value: 'vanilla' }]
                  : [
                      { label: 'Fabric', value: 'fabric' },
                      { label: 'Forge', value: 'forge' },
                      { label: 'Quilt', value: 'quilt' },
                      { label: 'NeoForge', value: 'neoforge' },
                      { label: 'Other', value: 'other' },
                    ]
              }
              value={serverSoftware()}
              disabled={saveAction.isPending}
              onChange={(event) => {
                const software = event.currentTarget.value;
                if (isMinecraftSoftware(software)) setServerSoftware(software);
              }}
            />
          </div>
        </section>
        <Input
          label="Banner image or GIF URL"
          name="banner_url"
          type="url"
          maxlength={2048}
          placeholder="https://example.com/banner.gif"
          hint="Optional. Paste an image or GIF URL; HTTPS is recommended."
          value={props.server?.banner_url ?? ''}
          disabled={saveAction.isPending}
        />
        <section class="grid gap-4 rounded-md border border-border p-4" aria-labelledby="server-links-heading">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="grid gap-1">
              <h2 id="server-links-heading" class="text-lg">Community links</h2>
              <p class="text-sm text-ink-muted">Add Discord, YouTube, or your website.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saveAction.isPending || links().length >= 10}
              onClick={() => {
                setLinks((current) => [
                  ...current,
                  { id: nextLinkId++, label: '', url: '' },
                ]);
              }}
            >
              Add link
            </Button>
          </div>
          <For each={links()}>
            {(link, index) => (
              <div class="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto]">
                <Input
                  label="Label"
                  aria-label={`Link ${index() + 1} label`}
                  maxlength={40}
                  placeholder="Discord"
                  value={link.label}
                  disabled={saveAction.isPending}
                  onInput={(event) =>
                    setLinks((current) =>
                      current.map((item) =>
                        item.id === link.id
                          ? { ...item, label: event.currentTarget.value }
                          : item,
                      ),
                    )
                  }
                />
                <Input
                  label="URL"
                  aria-label={`Link ${index() + 1} URL`}
                  type="url"
                  maxlength={2048}
                  placeholder="https://example.com"
                  value={link.url}
                  disabled={saveAction.isPending}
                  onInput={(event) =>
                    setLinks((current) =>
                      current.map((item) =>
                        item.id === link.id
                          ? { ...item, url: event.currentTarget.value }
                          : item,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remove link ${index() + 1}`}
                  disabled={saveAction.isPending}
                  onClick={() =>
                    setLinks((current) =>
                      current.filter((item) => item.id !== link.id),
                    )
                  }
                >
                  Remove
                </Button>
              </div>
            )}
          </For>
        </section>
        <section class="grid gap-4 rounded-md border border-border p-4" aria-labelledby="gallery-heading">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="grid gap-1">
              <h2 id="gallery-heading" class="text-lg">Gallery</h2>
              <p class="text-sm text-ink-muted">Add up to 10 public image URLs.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saveAction.isPending || galleryUrls().length >= 10}
              onClick={() => {
                setGalleryUrls((current) => [
                  ...current,
                  { id: nextGalleryId++, url: '' },
                ]);
              }}
            >
              Add image
            </Button>
          </div>
          <For each={galleryUrls()}>
            {(image, index) => (
              <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Input
                  label={`Image ${index() + 1} URL`}
                  type="url"
                  maxlength={2048}
                  placeholder="https://example.com/screenshot.png"
                  value={image.url}
                  disabled={saveAction.isPending}
                  onInput={(event) =>
                    setGalleryUrls((current) =>
                      current.map((item) =>
                        item.id === image.id
                          ? { ...item, url: event.currentTarget.value }
                          : item,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remove image ${index() + 1}`}
                  disabled={saveAction.isPending}
                  onClick={() =>
                    setGalleryUrls((current) =>
                      current.filter((item) => item.id !== image.id),
                    )
                  }
                >
                  Remove
                </Button>
              </div>
            )}
          </For>
        </section>
        <Select
          label="Region"
          name="region"
          options={[
            { label: 'Not specified', value: '' },
            ...serverRegions,
            ...(props.server?.region &&
            !serverRegions.some((option) => option.value === props.server?.region)
              ? [{ label: props.server.region, value: props.server.region }]
              : []),
          ]}
          value={props.server?.region ?? ''}
          disabled={saveAction.isPending}
        />
        <Input
          label="Tags"
          name="tags"
          placeholder="survival, community, vanilla"
          hint="Separate tags with commas. Use letters, numbers, and hyphens."
          value={props.server?.tags.join(', ') ?? ''}
          disabled={saveAction.isPending}
        />
        <div class="flex flex-wrap gap-3">
          <Button type="submit" size="lg" loading={saveAction.isPending}>
            {props.server ? 'Save changes' : 'Create listing'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={saveAction.isPending}
            onClick={() => navigate({ to: '/discover' })}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

function isMinecraftSoftware(
  value: string,
): value is ServerInput['minecraft_server_software'] {
  return [
    'vanilla',
    'fabric',
    'forge',
    'quilt',
    'neoforge',
    'other',
  ].includes(value);
}
