import { Box, Button, Checkbox, FormControlLabel, LinearProgress, Radio, RadioGroup } from '@mui/material'
import dayjs from 'dayjs'
import { Entity, MegalodonInterface } from 'megalodon'
import { SxProps, Theme } from '@mui/material/styles'
import { FormattedMessage } from 'react-intl'

type Props = {
  poll: Entity.Poll
  client: MegalodonInterface
  onRefresh: () => void
  sx?: SxProps<Theme>
}

export default function Poll(props: Props) {
  if (props.poll.voted || props.poll.expired) {
    return <PollResult {...props} />
  } else if (props.poll.multiple) {
    return <MultiplePoll {...props} />
  } else {
    return <SimplePoll {...props} />
  }
}

function SimplePoll(props: Props) {
  const vote = async () => {
    const elements = document.getElementsByName(props.poll.id)
    let checked: number | null = null
    elements.forEach((element, index) => {
      if ((element as HTMLInputElement).checked) {
        checked = index
      }
    })
    if (checked !== null) {
      await props.client.votePoll(props.poll.id, [checked])
      props.onRefresh()
    }
  }
  return (
    <Box sx={[{ my: 1 }, ...(Array.isArray(props.sx) ? props.sx : [props.sx])]}>
      <RadioGroup name={props.poll.id}>
        {props.poll.options.map((option, index) => (
          <FormControlLabel key={index} value={option.title} control={<Radio id={option.title} size="small" />} label={option.title} />
        ))}
      </RadioGroup>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
        <Button size="small" color="secondary" onClick={vote} variant="outlined">
          <FormattedMessage id="timeline.status.poll.vote" />
        </Button>
        <div>
          <FormattedMessage id="timeline.status.poll.people" values={{ num: props.poll.votes_count }} />
        </div>
        <div>
          <time dateTime={props.poll.expires_at}>{dayjs(props.poll.expires_at).format('YYYY-MM-DD HH:mm:ss')}</time>
        </div>
      </Box>
    </Box>
  )
}

function MultiplePoll(props: Props) {
  const vote = async () => {
    let checked: Array<number> = []
    props.poll.options.forEach((value, index) => {
      const element = document.getElementById(value.title) as HTMLInputElement
      if (element.checked) {
        checked = [...checked, index]
      }
    })
    if (checked.length > 0) {
      await props.client.votePoll(props.poll.id, checked)
      props.onRefresh()
    }
  }

  return (
    <Box sx={[{ my: 1 }, ...(Array.isArray(props.sx) ? props.sx : [props.sx])]}>
      {props.poll.options.map((option, index) => (
        <div key={index}>
          <FormControlLabel control={<Checkbox id={option.title} size="small" />} label={option.title} />
        </div>
      ))}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
        <Button size="small" color="secondary" onClick={vote} variant="outlined">
          <FormattedMessage id="timeline.status.poll.vote" />
        </Button>
        <div>
          <FormattedMessage id="timeline.status.poll.people" values={{ num: props.poll.votes_count }} />
        </div>
        <div>
          <time dateTime={props.poll.expires_at}>{dayjs(props.poll.expires_at).format('YYYY-MM-DD HH:mm:ss')}</time>
        </div>
      </Box>
    </Box>
  )
}

function PollResult(props: Props) {
  return (
    <Box sx={[{ my: 1 }, ...(Array.isArray(props.sx) ? props.sx : [props.sx])]}>
      {props.poll.options.map((option, index) => (
        <div key={index}>
          <Box component="span" sx={{ pr: 1 }}>
            {percent(option.votes_count ?? 0, props.poll.votes_count)}%
          </Box>
          <span>{option.title}</span>
          <LinearProgress variant="determinate" value={percent(option.votes_count ?? 0, props.poll.votes_count)} />
        </div>
      ))}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
        <Button size="small" color="secondary" onClick={props.onRefresh} variant="outlined">
          <FormattedMessage id="timeline.status.poll.refresh" />
        </Button>
        <div>
          <FormattedMessage id="timeline.status.poll.people" values={{ num: props.poll.votes_count }} />
        </div>
        {props.poll.expired ? (
          <div>
            <FormattedMessage id="timeline.status.poll.closed" />
          </div>
        ) : (
          <div>
            <time dateTime={props.poll.expires_at}>{dayjs(props.poll.expires_at).format('YYYY-MM-DD HH:mm:ss')}</time>
          </div>
        )}
      </Box>
    </Box>
  )
}

const percent = (votes: number, all: number) => {
  if (all > 0) {
    return Math.round((votes * 100) / all)
  } else {
    return 0
  }
}
