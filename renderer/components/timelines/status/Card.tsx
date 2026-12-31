import { Box } from '@mui/material'
import { invoke } from '@/utils/invoke'
import { Entity } from 'megalodon'

type Props = {
  card: Entity.Card
}

export default function Card(props: Props) {
  const openCard = () => {
    invoke('open-browser', props.card.url)
  }

  return (
    <Box
      sx={{
        border: 1,
        display: 'flex',
        borderColor: 'content.border',
        borderRadius: 1.5,
        width: '100%',
        cursor: 'pointer',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        mb: 0.5
      }}
      onClick={openCard}
    >
      <div style={{ height: '60px', width: '60px' }}>
        <Box component="img" src={props.card.image} alt={props.card.title} sx={{ width: '100%', height: '100%' }} />
      </div>
      <Box sx={{ px: 1, height: 60, width: 'calc(100% - 60px)' }}>
        <Box component="p" sx={{ textOverflow: 'ellipsis', overflow: 'hidden', width: '100%', whiteSpace: 'nowrap' }}>
          <strong>{props.card.title}</strong>
        </Box>
        <Box component="p" sx={{ textOverflow: 'ellipsis', overflow: 'hidden', width: '100%', whiteSpace: 'nowrap' }}>
          {props.card.description}
        </Box>
      </Box>
    </Box>
  )
}
