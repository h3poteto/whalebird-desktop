import emojify from '@/utils/emojify'
import { Avatar, Box } from '@mui/material'
import { Entity } from 'megalodon'
import { useRouter } from 'next/router'

type Props = {
  user: Entity.Account
}

export default function User(props: Props) {
  const router = useRouter()

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.outline', mr: 1, py: 0.5 }}>
      <Box sx={{ display: 'flex' }} onClick={() => openUser(props.user.id)}>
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
    </Box>
  )
}
