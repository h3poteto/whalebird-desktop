import { Avatar, Box, CircularProgress } from '@mui/material'
import { Entity } from 'megalodon'
import emojify from '@/utils/emojify'
import { useRouter } from 'next/router'

type Props = {
  users: Array<Entity.Account>
  loading: boolean
}

export default function Accounts(props: Props) {
  const router = useRouter()

  const openUser = (id: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, user_id: id, detail: true } })
  }

  return (
    <>
      <Box sx={{ overflowX: 'hidden', height: '100%', width: '100%' }}>
        {props.users.length > 0 ? (
          <>
            {props.users.map((user, index) => (
              <User key={index} user={user} openUser={openUser} />
            ))}
          </>
        ) : (
          <>
            {props.loading && (
              <Box sx={{ py: 2 }}>
                <CircularProgress size={24} sx={{ display: 'block', m: 'auto' }} />
              </Box>
            )}
          </>
        )}
      </Box>
    </>
  )
}

type UserProps = {
  user: Entity.Account
  openUser: (id: string) => void
}

function User(props: UserProps) {
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.outline', mr: 1, py: 0.5 }}>
      <Box sx={{ display: 'flex' }} onClick={() => props.openUser(props.user.id)}>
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
