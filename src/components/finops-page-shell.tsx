import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

export interface SkeletonBlock {
  title: string
  subtitle: string
  items: string[]
  tag?: string
}

interface FinOpsPageShellProps {
  title: string
  subtitle: string
  roleBadge: string
  jdMapping: string
  blocks: SkeletonBlock[]
}

export function FinOpsPageShell({
  title,
  subtitle,
  roleBadge,
  jdMapping,
  blocks,
}: FinOpsPageShellProps) {
  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
              <Badge variant='secondary'>{roleBadge}</Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>{subtitle}</p>
          </div>
          <Badge variant='outline' className='px-3 py-1 text-xs font-normal'>
            {jdMapping}
          </Badge>
        </div>

        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          {blocks.map((block) => (
            <Card key={block.title} className='flex flex-col'>
              <CardHeader className='pb-3'>
                <div className='flex items-center justify-between gap-2'>
                  <CardTitle className='text-base'>{block.title}</CardTitle>
                  {block.tag && (
                    <Badge variant='outline' className='text-xs font-normal'>
                      {block.tag}
                    </Badge>
                  )}
                </div>
                <CardDescription>{block.subtitle}</CardDescription>
              </CardHeader>
              <CardContent className='flex-1'>
                <ul className='space-y-2 text-sm text-muted-foreground'>
                  {block.items.map((item) => (
                    <li key={item} className='flex items-start gap-2'>
                      <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70' />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </Main>
    </>
  )
}
