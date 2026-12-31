import { Account, db } from '@/db'
import { Box, Chip, CircularProgress, List, ListItemButton, ListItemIcon, Paper } from '@mui/material'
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
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  p: 1.5,
  borderRadius: 2,
  '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'rgba(255, 255, 255, 0.2)' }
}

type LayoutProps = {
  children: React.ReactNode
}

export type Timeline = {
  id: string
  title: string
  icon: React.JSX.Element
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
      <Box component="section" sx={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden' }}>
        <Paper
          square
          elevation={0}
          className="theme-text-primary sidebar theme-bg timeline-scrollable"
          sx={{ width: 256, overflowY: 'hidden' }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <CircularProgress size={32} color="inherit" />
          </Box>
        </Paper>
        <TimelinesContext.Provider value={{ reloadMenu }}>{children}</TimelinesContext.Provider>
      </Box>
    )
  }

  return (
    <Box component="section" sx={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden' }}>
      <Jump opened={openJump} close={() => setOpenJump(false)} timelines={pages} />
      <Paper
        square
        elevation={0}
        className="theme-text-primary sidebar theme-bg timeline-scrollable"
        sx={{ width: 256, overflowY: 'hidden' }}
      >
        <Box className="my-profile" sx={{ maxWidth: '100%', pl: 2, mt: 1, mb: 2 }}>
          <p>{account?.username}</p>
          <p>@{account?.domain}</p>
        </Box>
        <List component="nav" sx={{ minWidth: 64, p: 1 }}>
          {pages.concat(followRequests).map(page => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={page.id}
              selected={router.asPath.includes(page.path)}
              onClick={() => router.push(page.path)}
              className="sidebar-menu-item theme-text-primary"
              title={page.title}
            >
              <ListItemIcon sx={{ minWidth: 0, mr: 2, color: 'inherit' }}>{page.icon}</ListItemIcon>
              <Box component="span" className="sidebar-menu" sx={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {page.title}
              </Box>
              {(page.id === 'notifications' && unreads[account?.id?.toString()]) ||
              (page.id === 'follow_requests' && unreads[`${account.id.toString()}_follow_requests`]) ? (
                <Box className="sidebar-toolchip" sx={{ ml: 'auto' }}>
                  <Chip
                    label={unreads[account.id.toString()] || unreads[`${account.id.toString()}_follow_requests`]}
                    size="small"
                    className="theme-text-primary theme-badge"
                  />
                </Box>
              ) : null}
            </ListItemButton>
          ))}
          {lists.map(list => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={list.id}
              selected={router.asPath.includes(`list_${list.id}`)}
              onClick={() => router.push({ pathname: `/accounts/${router.query.id}/list_${list.id}` })}
              className="sidebar-menu-item theme-text-primary"
              title={list.title}
            >
              <ListItemIcon sx={{ minWidth: 0, mr: 2, color: 'inherit' }}>
                <FaList />
              </ListItemIcon>
              <Box className="sidebar-menu" sx={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {list.title}
              </Box>
            </ListItemButton>
          ))}

          {followedTags.map(tag => (
            <ListItemButton
              sx={sidebarItemStyle}
              key={tag.name}
              selected={router.asPath.includes(`tag_${tag.name}`)}
              onClick={() => router.push({ pathname: `/accounts/${router.query.id}/tag_${tag.name}` })}
              className="sidebar-menu-item theme-text-primary"
              title={tag.name}
            >
              <ListItemIcon sx={{ minWidth: 0, mr: 2, color: 'inherit' }}>
                <FaHashtag />
              </ListItemIcon>
              <Box className="sidebar-menu" sx={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {tag.name}
              </Box>
            </ListItemButton>
          ))}
        </List>
      </Paper>
      <TimelinesContext.Provider value={{ reloadMenu }}>{children}</TimelinesContext.Provider>
    </Box>
  )
}
