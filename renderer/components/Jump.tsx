import { Dialog, DialogContent, List, ListItemButton, TextField } from '@mui/material'
import { useRouter } from 'next/router'
import { KeyboardEvent, useEffect, useState } from 'react'
import { useIntl } from 'react-intl'
import { Timeline } from './layouts/timelines'

type Props = {
  opened: boolean
  close: () => void
  timelines: Array<Timeline>
}

export default function Jump(props: Props) {
  const router = useRouter()
  const { formatMessage } = useIntl()
  const [keyword, setKeyword] = useState('')
  const [match, setMatch] = useState<Array<Timeline>>([])
  const [selected, setSelected] = useState(0)
  const [timelines, setTimelines] = useState<Array<Timeline>>([])

  const handleKeyPress = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (match[selected]) {
        jump(match[selected].path)
      }
    }
    if (event.key === 'ArrowUp') {
      setSelected(current => (current > 0 ? current - 1 : current))
    } else if (event.key === 'ArrowDown') {
      setSelected(current => (match[current + 1] ? current + 1 : current))
    }
  }

  useEffect(() => {
    if (keyword.length > 0) {
      const m = timelines
        .map(v => {
          if (v.title.toLowerCase().includes(keyword.toLowerCase())) {
            return v
          } else {
            return null
          }
        })
        .filter(v => v !== null)
      setMatch(m)
    } else {
      setMatch(timelines)
    }
  }, [keyword, timelines])

  useEffect(() => {
    setTimelines(props.timelines)
  }, [router.query.id, props.timelines])

  const jump = (path: string) => {
    props.close()
    setKeyword('')
    setSelected(0)
    console.log(path)
    router.push(path)
  }

  return (
    <Dialog open={props.opened} onClose={props.close} maxWidth="sm" fullWidth>
      <DialogContent>
        <TextField
          autoFocus
          margin="dense"
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          onKeyDown={handleKeyPress}
          label={formatMessage({ id: 'search.placeholder' })}
        />
        <List>
          {match.map((m, index) => (
            <ListItemButton key={index} selected={index === selected} onClick={() => jump(m.path)}>
              {m.title}
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  )
}
