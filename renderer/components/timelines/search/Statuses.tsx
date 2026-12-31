import { Entity, MegalodonInterface } from 'megalodon'
import { Virtuoso } from 'react-virtuoso'
import Status from '../status/Status'
import { Account } from '@/db'
import { Box, CircularProgress } from '@mui/material'

type Props = {
  client: MegalodonInterface
  account: Account
  statuses: Array<Entity.Status>
  loading: boolean
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
}

export default function Statuses(props: Props) {
  return (
    <>
      <Box sx={{ overflowX: 'hidden', height: '100%', width: '100%' }}>
        {props.statuses.length > 0 ? (
          <Virtuoso
            style={{ height: '100%' }}
            data={props.statuses}
            className="timeline-scrollable"
            itemContent={(index, status) => (
              <Status
                key={index}
                client={props.client}
                account={props.account}
                status={status}
                openMedia={props.openMedia}
                onRefresh={() => {}}
                filters={[]}
              />
            )}
          />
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
