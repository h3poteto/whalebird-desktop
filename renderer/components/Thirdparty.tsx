import { Dialog, DialogContent, DialogTitle, List, ListItem } from '@mui/material'
import { FormattedMessage } from 'react-intl'
import licenses from '../thirdparty.json'

type Props = {
  opened: boolean
  close: () => void
}

export default function Thirdparty(props: Props) {
  return (
    <Dialog open={props.opened} onClose={props.close} maxWidth="md" fullWidth>
      <DialogTitle>
        <FormattedMessage id="thirdparty.title" />
      </DialogTitle>
      <DialogContent className="timeline-scrollable" sx={{ height: 672 }}>
        <List>
          {Object.keys(licenses).map(key => (
            <ListItem key={key} sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>{key}</div>
              <div>{licenses[key].licenses}</div>
            </ListItem>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  )
}
