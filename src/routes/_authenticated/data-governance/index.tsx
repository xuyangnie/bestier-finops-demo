import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/data-governance/')({
  beforeLoad: () => {
    throw redirect({
      to: '/data-governance/lineage',
    })
  },
})
