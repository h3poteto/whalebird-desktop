import { Entity, MegalodonInterface } from 'megalodon'
import dayjs from 'dayjs'
import Body from './Body'
import Media from './Media'
import emojify from '@/utils/emojify'
import Card from './Card'
import Quote from './Quote'
import Poll from './Poll'
import { FormattedMessage, useIntl } from 'react-intl'
import { useRouter } from 'next/router'
import { MouseEventHandler, useState } from 'react'
import { findLink } from '@/utils/statusParser'
import { Account } from '@/db'
import { Avatar, Box, List, ListItemButton, Paper } from '@mui/material'
import { invoke } from '@/utils/invoke'

type Props = {
  status: Entity.Status
  account: Account
  client: MegalodonInterface
  onRefresh: (status: Entity.Status) => void
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
  filters: Array<Entity.Filter>
}

export default function Conversation(props: Props) {
  const status = originalStatus(props.status)
  const [spoilered, setSpoilered] = useState(status.spoiler_text.length > 0)
  const [ignoreFilter, setIgnoreFilter] = useState(false)
  const router = useRouter()
  const { formatMessage } = useIntl()

  const openStatus = () => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, status_id: status.id, detail: true } })
  }

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  const statusClicked: MouseEventHandler<HTMLDivElement> = e => {
    const url = findLink(e.target as HTMLElement, 'status-body')
    if (url) {
      invoke('open-browser', url)
      e.preventDefault()
      e.stopPropagation()
      return
    }

    openStatus()
  }

  if (
    !ignoreFilter &&
    props.filters.map(f => f.phrase).filter(keyword => props.status.content.toLowerCase().includes(keyword.toLowerCase())).length > 0
  ) {
    return (
      <Box sx={{ borderBottom: 1, borderColor: 'content.border', color: 'content.primary', mr: 1, py: 1, textAlign: 'center' }}>
        <FormattedMessage id="timeline.status.filtered" />
        <Box component="span" className="theme-text-subtle" sx={{ cursor: 'pointer', pl: 2 }} onClick={() => setIgnoreFilter(true)}>
          <FormattedMessage id="timeline.status.show_anyway" />
        </Box>
      </Box>
    )
  }

  const copyLink = () => {
    navigator.clipboard.writeText(status.url)
  }

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.border', mr: 1, py: 0.5, '&:hover': { bgcolor: 'content.hover' } }}>
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ p: 1, cursor: 'pointer', width: 56 }}>
          <Avatar
            src={status.account.avatar}
            onClick={() => openUser(status.account.id)}
            variant="circular"
            style={{ width: '40px', height: '40px' }}
            alt={formatMessage(
              {
                id: 'timeline.status.avatar'
              },
              { user: status.account.username }
            )}
          />
        </Box>
        <Box sx={{ color: 'content.primary', wordBreak: 'break-all', overflow: 'hidden', width: 'calc(100% - 56px)' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex' }}>
              <Box component="span" sx={{ color: 'content.secondary' }}>
                With{' '}
              </Box>
              <Box
                component="span"
                sx={{
                  color: 'content.primary',
                  fontWeight: 700,
                  textOverflow: 'ellipsis',
                  wordBreak: 'break-all',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  ml: 0.5,
                  '&:hover': { textDecoration: 'underline' }
                }}
                onClick={() => openUser(status.account.id)}
                dangerouslySetInnerHTML={{ __html: emojify(status.account.display_name, status.account.emojis) }}
              ></Box>
            </Box>
            <Box
              sx={{ color: 'content.secondary', textAlign: 'right', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
              onClick={openStatus}
            >
              <time dateTime={status.created_at}>{dayjs(status.created_at).format('YYYY-MM-DD HH:mm:ss')}</time>
            </Box>
          </Box>
          <Box className="status-body" sx={{ color: 'content.secondary' }}>
            <Body sx={{ my: 1 }} status={status} spoilered={spoilered} setSpoilered={setSpoilered} onClick={statusClicked} />
          </Box>
          {!spoilered && (
            <>
              {status.poll && <Poll poll={status.poll} onRefresh={() => props.onRefresh(status)} client={props.client} />}
              {status.quote && <Quote quote={status.quote} />}
              {status.card && <Card card={status.card} />}
              <Media media={status.media_attachments} sensitive={status.sensitive} openMedia={props.openMedia} />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {status.emoji_reactions &&
                  status.emoji_reactions.map(e => (
                    <Box component="button" key={e.name} sx={{ py: 0.5 }}>
                      {e.url ? <img src={e.url} style={{ height: '24px' }} /> : <span>{e.name}</span>}
                    </Box>
                  ))}
              </Box>
            </>
          )}
          <Box className="context-menu" sx={{ position: 'fixed', display: 'none', zIndex: 50 }} id={`context-${status.id}`}>
            <Paper sx={{ borderRadius: 1.5, bgcolor: 'content.menu' }}>
              <List sx={{ my: 1, p: 0 }}>
                <ListItemButton sx={{ borderRadius: 0, py: 0.75, px: 1.5, fontSize: '0.875rem', lineHeight: '1.25rem' }} onClick={copyLink}>
                  <FormattedMessage id="timeline.status.context_menu.copy_link" />
                </ListItemButton>
                <ListItemButton
                  sx={{ borderRadius: 0, py: 0.75, px: 1.5, fontSize: '0.875rem', lineHeight: '1.25rem' }}
                  onClick={openStatus}
                >
                  <FormattedMessage id="timeline.status.context_menu.open_detail" />
                </ListItemButton>
              </List>
            </Paper>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}

const originalStatus = (status: Entity.Status) => {
  if (status.reblog && !status.quote) {
    return status.reblog
  } else {
    return status
  }
}
