import { useMutation, useQueryClient } from '@tanstack/solid-query';
import { useNavigate } from '@tanstack/solid-router';
import { createSignal, Show } from 'solid-js';

import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import type { Server, ServerInput } from '../lib/servers';
import { createServer, updateServer } from '../lib/servers';

const regionOptions = [
  { label: 'Not specified', value: '' },
  { label: 'Africa', value: 'Africa' },
  { label: 'Asia', value: 'Asia' },
  { label: 'Europe', value: 'Europe' },
  { label: 'Middle East', value: 'Middle East' },
  { label: 'North America', value: 'North America' },
  { label: 'Oceania', value: 'Oceania' },
  { label: 'South America', value: 'South America' },
];

export function ServerForm(props: { server?: Server }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [formError, setFormError] = createSignal('');
  const saveAction = useMutation(() => ({
    mutationFn: (input: ServerInput) =>
      props.server
        ? updateServer(props.server.id, input)
        : createServer(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['servers'] });
      await navigate({ to: '/discover' });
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

    saveAction.mutate({
      name: String(formData.get('name') ?? ''),
      network: String(formData.get('network') ?? ''),
      port: rawPort,
      description: String(formData.get('description') ?? ''),
      banner_url: String(formData.get('banner_url') ?? ''),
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
          label="Description"
          name="description"
          maxlength={1000}
          placeholder="Tell players what makes your server special."
          value={props.server?.description ?? ''}
          disabled={saveAction.isPending}
        />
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
        <Select
          label="Region"
          name="region"
          options={[
            ...regionOptions,
            ...(props.server?.region &&
            !regionOptions.some((option) => option.value === props.server?.region)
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
