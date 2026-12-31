import { Button, Dialog, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { Entity, MegalodonInterface } from 'megalodon'
import { FormattedMessage } from 'react-intl'

type Props = {
  open: boolean
  close: () => void
  status: Entity.Status
  client: MegalodonInterface
}

export default function Report(props: Props) {
  const submit = async () => {
    const comment = document.getElementById('comment') as HTMLTextAreaElement
    await props.client.report(props.status.account.id, {
      status_ids: [props.status.id],
      comment: comment.value,
      forward: true
    })
    props.close()
  }

  return (
    <Dialog open={props.open} onClose={props.close} maxWidth="md" fullWidth>
      <DialogTitle>
        <FormattedMessage id="report.title" values={{ user: `@${props.status.account.username}` }} />
      </DialogTitle>
      <DialogContent>
        <form>
          <div className="block">
            <Typography>
              <FormattedMessage id="report.detail" />
            </Typography>
            <TextField id="comment" multiline rows={4} />
          </div>
          <Button variant="contained" className="mt-2" onClick={submit}>
            <FormattedMessage id="report.submit" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
