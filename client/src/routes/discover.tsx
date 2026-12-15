import { createFileRoute } from '@tanstack/solid-router'

export const Route = createFileRoute('/discover')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/discover"!</div>
}
