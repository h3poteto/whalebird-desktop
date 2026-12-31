import { Box, Button, Dialog, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { Entity, MegalodonInterface } from 'megalodon'
import { useEffect, useState } from 'react'
import { FormattedMessage } from 'react-intl'

type Props = {
  media: Entity.Attachment | undefined
  close: () => void
  client: MegalodonInterface
}

export default function EditMedia(props: Props) {
  const [description, setDescription] = useState('')

  useEffect(() => {
    if (props.media) {
      const f = async () => {
        const res = await props.client.getMedia(props.media.id)
        if (res.data.description) {
          setDescription(res.data.description)
        }
      }
      f()
    }
  }, [props.media, props.client])

  const submit = async () => {
    if (!props.media || !props.client) return
    await props.client.updateMedia(props.media.id, {
      description: description
    })
  }

  const onClose = () => {
    setDescription('')
    props.close()
  }

  return (
    <Dialog open={props.media !== undefined} onClose={onClose} maxWidth="xl" fullWidth>
      {props.media && (
        <>
          <DialogTitle>
            <FormattedMessage id="compose.edit_media.title" />
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Box sx={{ width: '25%' }}>
                <Typography>
                  <FormattedMessage id="compose.edit_media.label" />
                </Typography>
                <TextField id="description" multiline rows={4} value={description} onChange={ev => setDescription(ev.target.value)} />
                <Button variant="contained" sx={{ mt: 1 }} onClick={submit}>
                  <FormattedMessage id="compose.edit_media.submit" />
                </Button>
              </Box>
              <Box sx={{ width: '75%' }}>
                <Box component="img" src={props.media.preview_url} sx={{ objectFit: 'cover', m: 'auto' }} />
              </Box>
            </Box>
          </DialogContent>
        </>
      )}
    </Dialog>
  )
}
