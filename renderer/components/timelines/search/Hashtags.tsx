import { Box, CircularProgress } from '@mui/material'
import { Entity } from 'megalodon'
import { useRouter } from 'next/router'
import { FaHashtag } from 'react-icons/fa6'

type Props = {
  hashtags: Array<Entity.Tag>
  loading: boolean
}

export default function Hashtags(props: Props) {
  const router = useRouter()

  const openTag = (tag: string) => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, tag: tag, detail: true } })
  }

  return (
    <>
      <Box sx={{ overflowX: 'hidden', height: '100%', width: '100%' }}>
        {props.hashtags.length > 0 ? (
          <>
            {props.hashtags.map(hashtag => (
              <Hashtag key={hashtag.name} hashtag={hashtag} openTag={openTag} />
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

type HashtagProps = {
  hashtag: Entity.Tag
  openTag: (tag: string) => void
}

function Hashtag(props: HashtagProps) {
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'content.outline', mr: 1, py: 0.5 }}>
      <Box sx={{ display: 'flex' }}>
        <Box
          sx={{ cursor: 'pointer', color: 'content.emphasis', display: 'flex', alignItems: 'center', gap: 0.5 }}
          onClick={() => props.openTag(props.hashtag.name)}
        >
          <FaHashtag />
          {props.hashtag.name}
        </Box>
      </Box>
    </Box>
  )
}
