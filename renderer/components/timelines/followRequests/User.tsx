import emojify from '@/utils/emojify'
import { Avatar, Box } from '@mui/material'
import { Entity, MegalodonInterface } from 'megalodon'
import { useRouter } from 'next/router'
import { FaCheck, FaXmark } from 'react-icons/fa6'
import { useIntl } from 'react-intl'

type Props = {
  user: Entity.Account | Entity.FollowRequest
  client: MegalodonInterface
  refresh: () => Promise<void>
}

export default function User(props: Props) {
  const router = useRouter()
  const { formatMessage } = useIntl()

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  const authorize = async () => {
    await props.client.acceptFollowRequest(`${props.user.id}`)
    await props.refresh()
  }

  const reject = async () => {
    await props.client.rejectFollowRequest(`${props.user.id}`)
    await props.refresh()
  }

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.outline', mr: 1, p: 0.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex' }} onClick={() => openUser(`${props.user.id}`)}>
          <Box sx={{ cursor: 'pointer', width: 56 }}>
            <Avatar src={props.user.avatar} sx={{ width: 48, height: 48 }} />
          </Box>
          <div>
            <Box
              component="p"
              sx={{ color: 'content.emphasis' }}
              dangerouslySetInnerHTML={{ __html: emojify(props.user.display_name, props.user.emojis) }}
            />
            <Box component="p" sx={{ color: 'grey.500' }}>
              @{props.user.acct}
            </Box>
          </div>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <button title={formatMessage({ id: 'follow_requests.authorize' })} onClick={authorize}>
            <FaCheck />
          </button>
          <button title={formatMessage({ id: 'follow_requests.reject' })} onClick={reject}>
            <FaXmark />
          </button>
        </Box>
      </Box>
    </Box>
  )
}
