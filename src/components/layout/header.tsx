import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { sidebarData } from './data/sidebar-data'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

interface CrumbSegment {
  label: string
  url?: string
}

function resolveBreadcrumbs(pathname: string): CrumbSegment[] {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  for (const group of sidebarData.navGroups) {
    for (const item of group.items) {
      if ('url' in item && item.url) {
        const itemUrl =
          item.url.length > 1 ? item.url.replace(/\/+$/, '') : item.url
        if (itemUrl === normalized) {
          return [{ label: group.title }, { label: item.title }]
        }
      }
      if ('items' in item && item.items) {
        for (const sub of item.items) {
          if (!sub.url) continue
          const subUrl =
            sub.url.length > 1 ? sub.url.replace(/\/+$/, '') : sub.url
          if (subUrl === normalized) {
            const firstSubUrl = item.items[0]?.url
            return [
              {
                label: item.title,
                url: firstSubUrl && firstSubUrl !== sub.url ? firstSubUrl : undefined,
              },
              { label: sub.title },
            ]
          }
        }
      }
    }
  }
  return []
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const [offset, setOffset] = useState(0)
  const location = useLocation()

  const crumbs = useMemo(
    () => resolveBreadcrumbs(location.pathname),
    [location.pathname]
  )

  useEffect(() => {
    const onScroll = () => {
      setOffset(document.body.scrollTop || document.documentElement.scrollTop)
    }

    // Add scroll listener to the body
    document.addEventListener('scroll', onScroll, { passive: true })

    // Clean up the event listener on unmount
    return () => document.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'z-50 h-16',
        fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
        offset > 10 && fixed ? 'shadow' : 'shadow-none',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full items-center gap-3 p-4 sm:gap-4',
          offset > 10 &&
            fixed &&
            'after:absolute after:inset-0 after:-z-10 after:bg-background/20 after:backdrop-blur-lg'
        )}
      >
        <SidebarTrigger variant='outline' className='max-md:scale-125' />
        <Separator orientation='vertical' className='h-6' />
        {crumbs.length > 0 && (
          <Breadcrumb className='hidden md:flex shrink-0'>
            <BreadcrumbList>
              {crumbs.map((crumb, idx) => {
                const isLast = idx === crumbs.length - 1
                return (
                  <Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && <BreadcrumbSeparator />}
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage className='text-xs sm:text-sm'>
                          {crumb.label}
                        </BreadcrumbPage>
                      ) : crumb.url ? (
                        <BreadcrumbLink asChild className='text-xs sm:text-sm'>
                          <Link to={crumb.url}>{crumb.label}</Link>
                        </BreadcrumbLink>
                      ) : (
                        <span className='text-xs sm:text-sm'>{crumb.label}</span>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                )
              })}
            </BreadcrumbList>
          </Breadcrumb>
        )}
        {children}
      </div>
    </header>
  )
}
