import { Account, db } from '@/db'
import { Chip, CircularProgress, List, ListItemButton, ListItemIcon, Paper } from '@mui/material'
import generator, { Entity, MegalodonInterface } from 'megalodon'
import { useRouter } from 'next/router'
import { createContext, useContext, useEffect, useState } from 'react'
import { useHotkeys } from 'react-hotkeys-hook'
import { FaBell, FaBookmark, FaGlobe, FaHouse, FaList, FaStar, FaUsers, FaHashtag, FaUserPlus, FaEnvelope } from 'react-icons/fa6'
import { useIntl } from 'react-intl'
import Jump from '../Jump'
import { useUnreads } from '@/provider/unreads'

type Context = {
  reloadMenu: () => Promise<void>
}

const TimelinesContext = createContext<Context>({
  reloadMenu: async () => {}
})

TimelinesContext.displayName = 'TimelinesContext'

export const useTimelines = () => {
  return useContext(TimelinesContext)
}

const sidebarItemStyle = {
  '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'rgba(255, 255, 255, 0.2)' }
}

type LayoutProps = {
  children: React.ReactNode
}

export type Timeline = {
  id: string
  title: string
  icon: JSX.Element
  path: string
}

export default function Layout({ children }: LayoutProps) {
  const router = useRouter()
  const { formatMessage } = useIntl()
  const { unreads, setUnreads } = useUnreads()

  const [account, setAccount] = useState<Account | null>(null)
  const [lists, setLists] = useState<Array<Entity.List>>([])
  const [followedTags, setFollowedTags] = useState<Array<Entity.Tag>>([])
  const [openJump, setOpenJump] = useState(false)
  const [client, setClient] = useState<MegalodonInterface>()
  const [followRequests, setFollowRequests] = useState<Array<Timeline>>([])

  useHotkeys('mod+k', () => setOpenJump(current => !current))

  useEffect(() => {
    if (router.query.id) {
      const f = async () => {
        const acct = await db.accounts.get(parseInt(router.query.id as string))
        if (!acct) return
        setAccount(acct)
      }
      f()
    }
  }, [router.query.id])

  useEffect(() => {
    if (!account) return
    const c = generator(account.sns, account.url, account.access_token, 'Whalebird')
    setClient(c)
    const f = async () => {
      const res = await c.getLists()
      setLists(
        res.data.sort((a, b) => {
          if (a.title > b.title) {
            return 1
          } else {
            return -1
          }
        })
      )
    }
    f()
    const g = async () => {
      try {
        const res = await c.getFollowedTags()
        setFollowedTags(res.data)
      } catch (err) {
        setFollowedTags([])
        console.error(err)
      }
    }
    g()
    const r = async () => {
      const res = await c.getFollowRequests()
      if (res.data.length > 0) {
        setUnreads(current =>
          Object.assign({}, current, {
            [`${account.id?.toString()}_follow_requests`]: res.data.length
          })
        )
        setFollowRequests([
          {
            id: 'follow_requests',
            title: formatMessage({ id: 'timeline.follow_requests' }),
            icon: <FaUserPlus />,
            path: `/accounts/${router.query.id}/follow_requests`
          }
        ])
      } else {
        setFollowRequests([])
      }
    }
    r()
  }, [account])

  const pages: Array<Timeline> = [
    {
      id: 'home',
      title: formatMessage({ id: 'timeline.home' }),
      icon: <FaHouse />,
      path: `/accounts/${router.query.id}/home`
    },
    {
      id: 'notifications',
      title: formatMessage({ id: 'timeline.notifications' }),
      icon: <FaBell />,
      path: `/accounts/${router.query.id}/notifications`
    },
    {
      id: 'direct_messages',
      title: formatMessage({ id: 'timeline.direct_messages' }),
      icon: <FaEnvelope />,
      path: `/accounts/${router.query.id}/direct_messages`
    },
    {
      id: 'local',
      title: formatMessage({ id: 'timeline.local' }),
      icon: <FaUsers />,
      path: `/accounts/${router.query.id}/local`
    },
    {
      id: 'public',
      title: formatMessage({ id: 'timeline.public' }),
      icon: <FaGlobe />,
      path: `/accounts/${router.query.id}/public`
    },
    {
      id: 'favourites',
      title: formatMessage({ id: 'timeline.favourites' }),
      icon: <FaStar />,
      path: `/accounts/${router.query.id}/favourites`
    },
    {
      id: 'bookmarks',
      title: formatMessage({ id: 'timeline.bookmarks' }),
      icon: <FaBookmark />,
      path: `/accounts/${router.query.id}/bookmarks`
    }
  ]

  const reloadMenu = async () => {
    const res = await client.getFollowedTags()
    setFollowedTags(res.data)
  }

  if (!router.query.id) {
    return (
      <section className="flex h-screen w-full overflow-hidden">
        <Paper square elevation={0} className="theme-text-primary sidebar w-64 theme-bg timeline-scrollable overflow-y-hidden">
          <div className="flex justify-center items-center h-full">
            <CircularProgress size={32} color="inherit" />
          </div>
        </Paper>
        <TimelinesContext.Provider value={{ reloadMenu }}>{children}</TimelinesContext.Provider>
      </section>
    )
  }

  return (
    <section className="flex h-screen w-full overflow-hidden">
      <Jump opened={openJump} close={() => setOpenJump(false)} timelines={pages} />
      <Paper square elevation={0} className="theme-text-primary sidebar w-64 theme-bg timeline-scrollable overflow-y-hidden">
        <div className="max-w-full pl-4 mt-2 mb-4 my-profile">
          <p>{account?.username}</p>
          <p>@{account?.domain}</p>
        </div>
        <List component="nav" className="min-w-[64px] p-2">
          {pages.concat(followRequests).map(page => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={page.id}
              selected={router.asPath.includes(page.path)}
              onClick={() => router.push(page.path)}
              className="sidebar-menu-item theme-text-primary overflow-hidden whitespace-nowrap p-3 rounded-lg"
              title={page.title}
            >
              <ListItemIcon className="min-w-0 mr-4 text-inherit">{page.icon}</ListItemIcon>
              <span className="sidebar-menu text-ellipsis whitespace-nowrap overflow-hidden">{page.title}</span>
              {(page.id === 'notifications' && unreads[account?.id?.toString()]) ||
              (page.id === 'follow_requests' && unreads[`${account.id.toString()}_follow_requests`]) ? (
                <div className="sidebar-toolchip ml-auto">
                  <Chip
                    label={unreads[account.id.toString()] || unreads[`${account.id.toString()}_follow_requests`]}
                    size="small"
                    className="theme-text-primary theme-badge"
                  />
                </div>
              ) : null}
            </ListItemButton>
          ))}
          {lists.map(list => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={list.id}
              selected={router.asPath.includes(`list_${list.id}`)}
              onClick={() => router.push({ pathname: `/accounts/${router.query.id}/list_${list.id}` })}
              className="sidebar-menu-item theme-text-primary overflow-hidden whitespace-nowrap p-3 rounded-lg"
              title={list.title}
            >
              <ListItemIcon className="min-w-0 mr-4 text-inherit">
                <FaList />
              </ListItemIcon>
              <div className="sidebar-menu text-ellipsis whitespace-nowrap overflow-hidden">{list.title}</div>
            </ListItemButton>
          ))}

          {followedTags.map(tag => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={tag.name}
              selected={router.asPath.includes(`tag_${tag.name}`)}
              onClick={() => router.push({ pathname: `/accounts/${router.query.id}/tag_${tag.name}` })}
              className="sidebar-menu-item theme-text-primary overflow-hidden whitespace-nowrap p-3 rounded-lg"
              title={tag.name}
            >
              <ListItemIcon className="min-w-0 mr-4 text-inherit">
                <FaHashtag />
              </ListItemIcon>
              <div className="sidebar-menu text-ellipsis whitespace-nowrap overflow-hidden">{tag.name}</div>
            </ListItemButton>
          ))}
        </List>
      </Paper>
      <TimelinesContext.Provider value={{ reloadMenu }}>{children}</TimelinesContext.Provider>
    </section>
  )
}
