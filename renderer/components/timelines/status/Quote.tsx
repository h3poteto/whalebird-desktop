import { Box } from '@mui/material'
import { Entity } from 'megalodon'
import dayjs from 'dayjs'
import emojify from '@/utils/emojify'
import { FormattedMessage } from 'react-intl'
import { useRouter } from 'next/router'

type Props = {
  quote: Entity.QuotedStatus
}

function isFullQuote(quote: Entity.QuotedStatus): quote is Entity.Quote {
  return 'quoted_status' in quote
}

export default function Quote(props: Props) {
  const { quote } = props
  const router = useRouter()

  if (quote.state !== 'accepted') {
    return (
      <Box
        sx={{
          border: 1,
          borderColor: 'content.outline',
          borderRadius: 1.5,
          p: 1,
          my: 0.5,
          fontSize: '0.875rem',
          lineHeight: '1.25rem',
          color: 'content.tertiary'
        }}
      >
        <QuoteStateMessage state={quote.state} />
      </Box>
    )
  }

  if (!isFullQuote(quote) || !quote.quoted_status) {
    return null
  }

  const status = quote.quoted_status

  const openQuotedStatus = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, status_id: status.id, detail: true } })
  }

  return (
    <Box
      sx={[
        {
          border: 1,
          borderColor: 'content.outline',
          borderRadius: 1.5,
          p: 1,
          my: 0.5,
          cursor: 'pointer',
          overflow: 'hidden',
          '&:hover': { bgcolor: 'grey.50' }
        },
        theme => theme.applyStyles('dark', { '&:hover': { bgcolor: 'grey.700' } })
      ]}
      onClick={openQuotedStatus}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.875rem', lineHeight: '1.25rem' }}>
        <Box component="img" src={status.account.avatar} sx={{ borderRadius: 1, width: 16, height: 16 }} alt={status.account.username} />
        <Box
          component="span"
          sx={{ fontWeight: 700, color: 'content.primary', textOverflow: 'ellipsis', overflow: 'hidden' }}
          dangerouslySetInnerHTML={{ __html: emojify(status.account.display_name, status.account.emojis) }}
        />
        <Box component="span" sx={{ color: 'content.tertiary' }}>
          @{status.account.acct}
        </Box>
        <Box component="span" sx={{ color: 'content.tertiary', ml: 'auto', fontSize: '0.75rem', lineHeight: '1rem', whiteSpace: 'nowrap' }}>
          <time dateTime={status.created_at}>{dayjs(status.created_at).format('YYYY-MM-DD HH:mm:ss')}</time>
        </Box>
      </Box>
      <Box
        className="raw-html"
        sx={{ fontWeight: 100, fontSize: '0.875rem', lineHeight: '1.25rem', mt: 0.5, color: 'content.primary', wordWrap: 'break-word' }}

        dangerouslySetInnerHTML={{ __html: emojify(status.content, status.emojis) }}
      />
      {status.media_attachments.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
          {status.media_attachments.slice(0, 4).map(media => (
            <Box key={media.id} sx={{ borderRadius: 1, overflow: 'hidden', height: 48, width: 48 }}>
              <Box
                component="img"
                src={media.preview_url || media.url}
                alt={media.description || ''}
                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}

function QuoteStateMessage({ state }: { state: Entity.QuoteState }) {
  switch (state) {
    case 'pending':
      return <FormattedMessage id="timeline.status.quote.pending" />
    case 'rejected':
      return <FormattedMessage id="timeline.status.quote.rejected" />
    case 'deleted':
      return <FormattedMessage id="timeline.status.quote.deleted" />
    default:
      return <FormattedMessage id="timeline.status.quote.unavailable" />
  }
}
