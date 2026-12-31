import { Account } from '@/db'
import { Entity, MegalodonInterface, WebSocketInterface } from 'megalodon'
import { useEffect, useState, useCallback, useRef } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'
import { Virtuoso } from 'react-virtuoso'
import Conversation from './status/Conversation'
import { Box, CircularProgress } from '@mui/material'
import { useRouter } from 'next/router'
import Detail from '../detail/Detail'
import { FaRotateRight } from 'react-icons/fa6'

const TIMELINE_STATUSES_COUNT = 30
const TIMELINE_MAX_STATUSES = 2147483647

type Props = {
  account: Account
  client: MegalodonInterface
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
}

export default function DirectMessages(props: Props) {
  const [directMessages, setDirectMessages] = useState<Array<Entity.Status>>([])
  const [unreadDirectMessages, setUnreadDirectMessages] = useState<Array<Entity.Status>>([])
  const [firstItemIndex, setFirstItemIndex] = useState(TIMELINE_MAX_STATUSES)
  const [filters, setFilters] = useState<Array<Entity.Filter>>([])
  const [reached, setReached] = useState(false)

  const scrollerRef = useRef<HTMLElement | null>(null)
  const streaming = useRef<WebSocketInterface | null>(null)
  const router = useRouter()
  const { formatMessage } = useIntl()

  useEffect(() => {
    const f = async () => {
      const f = await loadFilter(props.client)
      setFilters(f)
      const res = await loadDirectMessages(props.client)
      setDirectMessages(res)
      streaming.current = await props.client.userStreaming()
      streaming.current.on('connect', () => {
        console.log('connected to direct messages')
      })
      streaming.current.on('update', (status: Entity.Status) => {
        if (status.visibility === 'direct') {
          if (scrollerRef.current && scrollerRef.current.scrollTop > 10) {
            setUnreadDirectMessages(current => [status, ...current])
          } else {
            setDirectMessages(current => [status, ...current])
          }
        }
      })
    }
    f()

    return () => {
      setUnreadDirectMessages([])
      setFirstItemIndex(TIMELINE_MAX_STATUSES)
      setDirectMessages([])
      if (streaming.current) {
        streaming.current.removeAllListeners()
        streaming.current.stop()
        streaming.current = null
        console.log('closed direct messages')
      }
    }
  }, [props.client])

  const loadFilter = async (client: MegalodonInterface): Promise<Array<Entity.Filter>> => {
    const res = await client.getFilters()
    return res.data.filter(f => f.context.includes('home'))
  }

  const loadDirectMessages = async (client: MegalodonInterface, maxId?: string): Promise<Array<Entity.Status>> => {
    let options = { limit: 30 }
    if (maxId) {
      options = Object.assign({}, options, { max_id: maxId })
    }
    const res = await client.getConversationTimeline(options)
    return res.data.map(conversation => conversation.last_status).filter(status => status !== null)
  }

  const updateStatus = (status: Entity.Status) => {
    const renew = directMessages.map(s => {
      if (s.id === status.id) {
        return status
      } else if (s.reblog && s.reblog.id === status.id) {
        return Object.assign({}, s, { reblog: status })
      }
      return s
    })
    setDirectMessages(renew)
  }

  const reload = useCallback(async () => {
    const res = await loadDirectMessages(props.client)
    setDirectMessages(res)
  }, [props.client])

  const loadMore = useCallback(async () => {
    if (reached) return
    console.debug('appending')
    try {
      const append = await loadDirectMessages(props.client, directMessages[directMessages.length - 1].id)
      if (append.length === 0) {
        setReached(true)
      }
      setDirectMessages(last => [...last, ...append])
    } catch (err) {
      console.error(err)
    }
  }, [props.client, directMessages, setDirectMessages, reached, setReached])

  const prependUnreads = useCallback(() => {
    console.debug('prepending')
    const u = unreadDirectMessages.slice().reverse().slice(0, TIMELINE_STATUSES_COUNT).reverse()
    const remains = u.slice(0, -1 * TIMELINE_STATUSES_COUNT)
    setUnreadDirectMessages(() => remains)
    setFirstItemIndex(() => firstItemIndex - u.length)
    setDirectMessages(() => [...u, ...directMessages])
    return false
  }, [firstItemIndex, directMessages, setDirectMessages, unreadDirectMessages])

  const timelineClass = () => {
    if (router.query.detail) {
      return 'timeline-with-drawer'
    }
    return 'timeline'
  }

  const backToTop = () => {
    scrollerRef.current.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  return (
    <Box className="timeline-wrapper" sx={{ display: 'flex' }}>
      <Box component="section" className={timelineClass()} sx={{ height: '100%' }}>
        <Box className="theme-bg theme-text-primary" sx={{ width: '100%', p: 1, display: 'flex', justifyContent: 'space-between' }}>
          <Box sx={{ fontSize: '1.125rem', lineHeight: '1.75rem', fontWeight: 700, cursor: 'pointer' }} onClick={() => backToTop()}>
            <FormattedMessage id="timeline.direct_messages" />
          </Box>
          <Box sx={{ width: 256, fontSize: '0.75rem', lineHeight: '1rem', textAlign: 'right' }}>
            <Box
              component="button"
              sx={{ color: 'grey.400', fontSize: '1rem', py: 0.5, px: 1 }}
              title={formatMessage({ id: 'timeline.reload' })}
              onClick={reload}
            >
              <FaRotateRight />
            </Box>
          </Box>
        </Box>
        <Box className="timeline" sx={{ overflowY: 'auto', width: '100%', overflowX: 'hidden', height: 'calc(100% - 44px)' }}>
          {directMessages.length > 0 ? (
            <Virtuoso
              style={{ height: '100%' }}
              scrollerRef={ref => {
                scrollerRef.current = ref as HTMLElement
              }}
              firstItemIndex={firstItemIndex}
              atTopStateChange={prependUnreads}
              className="timeline-scrollable"
              data={directMessages}
              endReached={loadMore}
              itemContent={(_, status) => (
                <Conversation
                  client={props.client}
                  account={props.account}
                  status={status}
                  onRefresh={updateStatus}
                  key={status.id}
                  openMedia={props.openMedia}
                  filters={filters}
                />
              )}
            />
          ) : (
            <Box sx={{ width: '100%', pt: 3, height: '100%' }}>
              <CircularProgress size={24} sx={{ display: 'block', m: 'auto' }} />
            </Box>
          )}
        </Box>
      </Box>
      <Detail client={props.client} account={props.account} className="detail" openMedia={props.openMedia} />
    </Box>
  )
}
