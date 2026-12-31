import { Entity } from 'megalodon'
import { FaUserPlus } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'
import emojify from '@/utils/emojify'
import { Avatar, Box } from '@mui/material'
import { blue } from '@mui/material/colors'
import { useRouter } from 'next/router'

type Props = {
  notification: Entity.Notification
}

export default function Follow(props: Props) {
  const { formatMessage } = useIntl()
  const router = useRouter()

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.border', mr: 1, py: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ width: '56px' }}>
          <FaUserPlus color={blue[600]} style={{ width: 16, marginLeft: 'auto', marginRight: 8 }} />
        </div>
        <Box
          sx={{ cursor: 'pointer', color: 'content.primary', width: 'calc(100% - 56px)' }}

          onClick={() => openUser(props.notification.account.id)}
        >
          <span
            dangerouslySetInnerHTML={{
              __html: emojify(
                formatMessage(
                  {
                    id: actionId(props.notification)
                  },
                  { user: props.notification.account.username }
                ),
                props.notification.account.emojis
              )
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ p: 1, cursor: 'pointer', width: 56 }}>
          <Avatar
            src={props.notification.account.avatar}
            onClick={() => openUser(props.notification.account.id)}
            variant="rounded"
            style={{ width: '40px', height: '40px' }}
            alt={formatMessage({ id: 'timeline.status.avatar' }, { user: props.notification.account.username })}
          />
        </Box>
        <div style={{ width: 'calc(100% - 56px)' }}>
          <Box sx={{ display: 'flex', cursor: 'pointer' }} onClick={() => openUser(props.notification.account.id)}>
            <Box
              component="span"
              sx={{ color: 'content.primary', textOverflow: 'ellipsis', wordBreak: 'break-all', overflow: 'hidden' }}
              dangerouslySetInnerHTML={{ __html: emojify(props.notification.account.display_name, props.notification.account.emojis) }}
            ></Box>
            <Box component="span" sx={{ color: 'content.secondary', textOverflow: 'ellipsis', wordBreak: 'break-all', overflow: 'hidden' }}>
              @{props.notification.account.acct}
            </Box>
          </Box>
          <Box sx={{ color: 'content.secondary' }}>
            <FormattedMessage id="notification.follow.followers" values={{ num: props.notification.account.followers_count }} />
          </Box>
        </div>
      </Box>
    </Box>
  )
}

const actionId = (notification: Entity.Notification) => {
  if (notification.type === 'follow_request') {
    return 'notification.follow_request.body'
  } else {
    return 'notification.follow.body'
  }
}
