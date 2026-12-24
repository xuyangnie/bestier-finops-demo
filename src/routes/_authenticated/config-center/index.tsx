import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/config-center/')({
  beforeLoad: () => {
    throw redirect({
      to: '/config-center/connectors',
    })
  },
})
