import { Box, Button } from '@mui/material'
import { Entity } from 'megalodon'
import { useState } from 'react'
import { FaArrowUpRightFromSquare, FaEyeSlash } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'

type Props = {
  media: Array<Entity.Attachment>
  sensitive: boolean
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
}
export default function Media(props: Props) {
  const [sensitive, setSensitive] = useState(props.sensitive)
  const { formatMessage } = useIntl()

  const openMediaWindow = (url: string) => {
    window.open(url, '_blank', 'frame=false')
  }

  if (props.media.length > 0) {
    return (
      <Box sx={{ position: 'relative' }}>
        {sensitive ? (
          <Button size="small" onClick={() => setSensitive(false)} variant="outlined" sx={{ my: 0.5 }} color="inherit">
            <FormattedMessage id="timeline.status.cw" />
          </Button>
        ) : (
          <>
            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {props.media.map((media, key) => (
                <Box key={key} sx={{ position: 'relative' }}>
                  <Box
                    component="button"
                    sx={{ position: 'absolute', bgcolor: 'grey.600', color: 'grey.200', top: 4, left: 4, p: 0.5, borderRadius: 1 }}
                    onClick={() => setSensitive(true)}
                    title={formatMessage({ id: 'timeline.status.hide_media' })}
                  >
                    <FaEyeSlash />
                  </Box>
                  <Attachment attachment={media} openMedia={() => props.openMedia(props.media, key)} />
                  <Box
                    component="button"
                    sx={{ position: 'absolute', bgcolor: 'grey.600', color: 'grey.200', top: 4, right: 4, p: 0.5, borderRadius: 1 }}
                    onClick={() => openMediaWindow(props.media[key].url)}
                    title={formatMessage({ id: 'timeline.status.open_media_window' })}
                  >
                    <FaArrowUpRightFromSquare />
                  </Box>
                </Box>
              ))}
            </Box>
          </>
        )}
      </Box>
    )
  } else {
    return null
  }
}

type AttachmentProps = {
  attachment: Entity.Attachment
  openMedia: () => void
}

function Attachment(props: AttachmentProps) {
  return (
    <Box
      component="img"
      src={props.attachment.preview_url}
      sx={{ mb: 1, maxWidth: '100%', cursor: 'pointer', height: 144 }}

      alt={props.attachment.description}
      title={props.attachment.description}
      onClick={props.openMedia}
    />
  )
}
