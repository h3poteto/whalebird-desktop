import { Entity, MegalodonInterface } from 'megalodon'
import dayjs from 'dayjs'
import Body from './Body'
import Media from './Media'
import emojify from '@/utils/emojify'
import Card from './Card'
import Quote from './Quote'
import Poll from './Poll'
import { FormattedMessage, useIntl } from 'react-intl'
import Actions from './Actions'
import { useRouter } from 'next/router'
import { MouseEventHandler, useState } from 'react'
import { findAccount, findLink, ParsedAccount, accountMatch, findTag } from '@/utils/statusParser'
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

export default function Status(props: Props) {
  const status = originalStatus(props.status)
  const [spoilered, setSpoilered] = useState(status.spoiler_text.length > 0)
  const [ignoreFilter, setIgnoreFilter] = useState(false)
  const router = useRouter()
  const { formatMessage } = useIntl()

  const onRefresh = async () => {
    const res = await props.client.getStatus(status.id)
    props.onRefresh(res.data)
  }

  const openStatus = () => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, status_id: status.id, detail: true } })
  }

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  const statusClicked: MouseEventHandler<HTMLDivElement> = async e => {
    const parsedAccount = findAccount(e.target as HTMLElement, 'status-body')
    if (parsedAccount) {
      e.preventDefault()
      e.stopPropagation()

      const account = await searchAccount(parsedAccount, props.status, props.client, props.account.domain)
      if (account) {
        router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: account.id, detail: true } })
      } else {
        console.warn('account not found', parsedAccount)
      }
      return
    }

    const parsedTag = findTag(e.target as HTMLElement, 'status-body')
    if (parsedTag) {
      e.preventDefault()
      e.stopPropagation()
      router.push({ query: { id: router.query.id, timeline: router.query.timeline, tag: parsedTag, detail: true } })
      return
    }

    const url = findLink(e.target as HTMLElement, 'status-body')
    if (url) {
      invoke('open-browser', url)
      e.preventDefault()
      e.stopPropagation()
      return
    }

    // If no special element was clicked, open status detail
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
      {rebloggedHeader(
        props.status,
        formatMessage(
          {
            id: 'timeline.status.avatar'
          },
          { user: status.account.username }
        )
      )}
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ p: 1, cursor: 'pointer', width: 56 }}>
          <Avatar
            src={status.account.avatar}
            onClick={() => openUser(status.account.id)}
            variant="rounded"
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
            <Box
              sx={{ display: 'flex', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
              onClick={() => openUser(status.account.id)}
            >
              <Box
                component="span"
                sx={{ color: 'content.primary', fontWeight: 700, textOverflow: 'ellipsis', wordBreak: 'break-all', overflow: 'hidden' }}
                dangerouslySetInnerHTML={{ __html: emojify(status.account.display_name, status.account.emojis) }}
              ></Box>
              <Box
                component="span"
                sx={{ color: 'content.secondary', ml: 1, textOverflow: 'ellipsis', wordBreak: 'break-all', overflow: 'hidden' }}
              >
                @{status.account.acct}
              </Box>
            </Box>
            <Box
              sx={{ color: 'content.secondary', textAlign: 'right', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
              onClick={openStatus}
            >
              <time dateTime={status.created_at}>{dayjs(status.created_at).format('YYYY-MM-DD HH:mm:ss')}</time>
            </Box>
          </Box>
          <Box className="status-body" sx={{ cursor: 'pointer' }}>
            <Body sx={{ my: 1 }} status={status} spoilered={spoilered} setSpoilered={setSpoilered} onClick={statusClicked} />
          </Box>
          {!spoilered && (
            <>
              {status.poll && <Poll poll={status.poll} onRefresh={onRefresh} client={props.client} />}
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

          <Actions status={status} client={props.client} account={props.account} onRefresh={onRefresh} />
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

const rebloggedHeader = (status: Entity.Status, alt: string) => {
  if (status.reblog && !status.quote) {
    return (
      <Box sx={{ display: 'flex', color: 'content.secondary' }}>
        <Box sx={{ display: 'grid', justifyItems: 'end', pr: 1, width: 40 }}>
          <Avatar src={status.account.avatar} variant="rounded" alt={alt} sx={{ width: 24, height: 24 }} />
        </Box>
        <div style={{ width: 'calc(100% - 40px)' }}>
          <FormattedMessage id="timeline.status.boosted" values={{ user: status.account.username }} />
        </div>
      </Box>
    )
  } else {
    return null
  }
}

async function searchAccount(account: ParsedAccount, status: Entity.Status, client: MegalodonInterface, domain: string) {
  if (status.in_reply_to_account_id) {
    const res = await client.getAccount(status.in_reply_to_account_id)
    if (res.status === 200) {
      const user = accountMatch([res.data], account, domain)
      if (user) return user
    }
  }
  if (status.in_reply_to_id) {
    const res = await client.getStatusContext(status.id)
    if (res.status === 200) {
      const accounts: Array<Entity.Account> = res.data.ancestors.map(s => s.account).concat(res.data.descendants.map(s => s.account))
      const user = accountMatch(accounts, account, domain)
      if (user) return user
    }
  }
  const res = await client.searchAccount(account.url, { resolve: true })
  if (res.data.length === 0) return null
  const user = accountMatch(res.data, account, domain)
  if (user) return user
  return null
}
