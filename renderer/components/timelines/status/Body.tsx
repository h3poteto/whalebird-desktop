import { Entity } from 'megalodon'
import { SxProps, Theme } from '@mui/material/styles'
import { Dispatch, HTMLAttributes, SetStateAction } from 'react'
import emojify from '@/utils/emojify'
import { FormattedMessage } from 'react-intl'
import { Box, Button } from '@mui/material'

type Props = {
  status: Entity.Status
  spoilered: boolean
  setSpoilered: Dispatch<SetStateAction<boolean>>
  onClick?: (e: any) => void
  sx?: SxProps<Theme>
} & HTMLAttributes<HTMLElement>

export default function Body(props: Props) {
  const { spoilered, setSpoilered } = props

  const spoiler = () => {
    if (props.status.spoiler_text.length > 0) {
      return (
        <div className="raw-html">
          <Box
            className="spoiler-text"
            sx={{ fontWeight: 100 }}
            style={Object.assign({ wordWrap: 'break-word' }, props.style)}
            dangerouslySetInnerHTML={{ __html: emojify(props.status.spoiler_text, props.status.emojis) }}
            onClick={props.onClick}
          />
          <Button size="small" onClick={() => setSpoilered(current => !current)} variant="outlined" color="inherit">
            {spoilered ? <FormattedMessage id="timeline.status.show_more" /> : <FormattedMessage id="timeline.status.show_less" />}
          </Button>
        </div>
      )
    } else {
      return null
    }
  }

  return (
    <>
      {spoiler()}
      {!spoilered && (
        <Box
          className="raw-html"
          sx={[{ fontWeight: 100 }, ...(Array.isArray(props.sx) ? props.sx : [props.sx])]}
          style={Object.assign({ wordWrap: 'break-word' }, props.style)}
          dangerouslySetInnerHTML={{ __html: emojify(props.status.content, props.status.emojis) }}
          onClick={props.onClick}
        />
      )}
    </>
  )
}
