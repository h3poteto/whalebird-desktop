import { ChangeEvent, Dispatch, KeyboardEvent, SetStateAction, useEffect, useRef, useState } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'
import {
  FaEnvelope,
  FaFaceLaughBeam,
  FaGlobe,
  FaListCheck,
  FaLock,
  FaLockOpen,
  FaPaperPlane,
  FaPaperclip,
  FaPencil,
  FaXmark,
  FaUsers
} from 'react-icons/fa6'
import { Entity, MegalodonInterface } from 'megalodon'
import { useToast } from '@/provider/toast'
import EmojiPicker from '@/components/EmojiPicker'
import EditMedia from './EditMedia'
import { Box, Button, Checkbox, FormControlLabel, IconButton, Menu, MenuItem, Radio, Switch, TextField } from '@mui/material'
import { grey } from '@mui/material/colors'
import { Account } from '@/db'

type Visibility = 'public' | 'unlisted' | 'private' | 'direct' | 'local'

const visibilities: Array<Visibility> = ['public', 'local', 'unlisted', 'private', 'direct']

const actionButtonStyle = { color: 'grey.400', fontSize: '1rem', '&:hover': { color: 'grey.600' } }

type Props = {
  client: MegalodonInterface
  in_reply_to?: Entity.Status
  account: Account
}

type Poll = {
  options: Array<string>
  expires_in: number
  multiple: boolean
}

export default function Compose(props: Props) {
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('public')
  const [cw, setCW] = useState(false)
  const [spoiler, setSpoiler] = useState('')
  const [attachments, setAttachments] = useState<Array<Entity.Attachment | Entity.AsyncAttachment>>([])
  const [poll, setPoll] = useState<Poll | null>(null)
  const [loading, setLoading] = useState(false)
  const [editMedia, setEditMedia] = useState<Entity.Attachment>()
  const [maxCharacters, setMaxCharacters] = useState<number | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [visibilityAnchor, setVisibilityAnchor] = useState<HTMLElement | null>(null)
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null)

  const { formatMessage } = useIntl()
  const uploaderRef = useRef(null)
  const showToast = useToast()

  useEffect(() => {
    if (!props.client) return
    const f = async () => {
      const instance = await props.client.getInstance()
      if (instance.data.configuration.statuses.max_characters) {
        setMaxCharacters(instance.data.configuration.statuses.max_characters)
      }
    }
    f()
  }, [props.client])

  useEffect(() => {
    if (!cw) {
      setSpoiler('')
    }
  }, [cw])

  useEffect(() => {
    if (props.in_reply_to) {
      const f = async () => {
        const myself = await props.client.verifyAccountCredentials()
        const mentionAccounts = [props.in_reply_to.account.acct, ...props.in_reply_to.mentions.map(a => a.acct)]
          .filter((a, i, self) => self.indexOf(a) === i)
          .filter(a => a !== myself.data.username)
        setBody(`${mentionAccounts.map(m => `@${m}`).join(' ')} `)
        setVisibility(props.in_reply_to.visibility)
      }
      f()
    }
  }, [props.in_reply_to])

  useEffect(() => {
    if (maxCharacters) {
      setRemaining(maxCharacters - body.length - spoiler.length)
    }
  }, [maxCharacters, body, spoiler])

  const post = async () => {
    if (props.account.sns !== 'pixelfed' && body.length === 0) return
    if (props.account.sns === 'pixelfed' && attachments.length === 0) {
      showToast({ text: formatMessage({ id: 'alert.validation.attachment_required' }), type: 'failure' })
      return
    }
    let options = { visibility: visibility }
    if (props.in_reply_to) {
      options = Object.assign({}, options, {
        in_reply_to_id: props.in_reply_to.id
      })
    }
    if (cw) {
      options = Object.assign({}, options, {
        spoiler_text: spoiler
      })
    }
    if (attachments.length > 0) {
      options = Object.assign({}, options, {
        media_ids: attachments.map(m => m.id)
      })
    }
    const sensitive = document.getElementById('sensitive') as HTMLInputElement
    if (sensitive && sensitive.checked) {
      options = Object.assign({}, options, {
        sensitive: sensitive.checked
      })
    }
    if (poll && poll.options.length > 0) {
      options = Object.assign({}, options, {
        poll: poll
      })
    }
    setLoading(true)
    try {
      await props.client.postStatus(body, options)
      reset()
    } catch (err) {
      console.error(err)
      showToast({ text: formatMessage({ id: 'alert.compose.post_failed' }), type: 'failure' })
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setBody('')
    setSpoiler('')
    setCW(false)
    setAttachments([])
    setPoll(null)
    setMaxCharacters(null)
  }

  const handleKeyPress = (event: KeyboardEvent) => {
    if ((event.ctrlKey === true && event.key === 'Enter') || (event.metaKey === true && event.key === 'Enter')) {
      post()
    }
  }

  const selectFile = () => {
    if (uploaderRef.current) {
      uploaderRef.current.click()
    }
  }

  const fileChanged = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.item(0)
    if (file === null || file === undefined) {
      return
    }
    if (attachments.length >= 4) {
      showToast({ text: formatMessage({ id: 'alert.validation.attachment_length' }, { limit: 4 }), type: 'failure' })
      return
    }
    if (!file.type.includes('image') && !file.type.includes('video')) {
      showToast({ text: formatMessage({ id: 'alert.validation.attachment_type' }), type: 'failure' })
      return
    }
    setLoading(true)
    try {
      const res = await props.client.uploadMedia(file)
      setAttachments(current => [...current, res.data])
    } catch {
      showToast({ text: formatMessage({ id: 'alert.upload_error' }), type: 'failure' })
    } finally {
      setLoading(false)
    }
  }

  const removeFile = (index: number) => {
    setAttachments(current => current.filter((_, i) => i !== index))
  }

  const openDescription = (index: number) => {
    setEditMedia(attachments[index])
  }

  const closeDescription = () => {
    setEditMedia(undefined)
  }

  const togglePoll = () => {
    if (poll) {
      setPoll(null)
    } else {
      setPoll(defaultPoll())
    }
  }

  const onEmojiSelect = emoji => {
    const textarea = document.getElementById('body') as HTMLTextAreaElement
    const cursor = textarea.selectionStart
    if (emoji.native) {
      setBody(current => `${current.slice(0, cursor)}${emoji.native} ${current.slice(cursor)}`)
    } else if (emoji.shortcodes) {
      setBody(current => `${current.slice(0, cursor)}${emoji.shortcodes} ${current.slice(cursor)}`)
    }
    setEmojiAnchor(null)
  }

  return (
    <Box sx={{ px: 2, pb: 2 }}>
      <form id="form">
        {cw && (
          <TextField
            id="spoiler"
            sx={{ mb: 1 }}
            value={spoiler}
            onChange={ev => setSpoiler(ev.target.value)}
            placeholder={formatMessage({ id: 'compose.spoiler.placeholder' })}
          />
        )}
        <Box sx={{ position: 'relative' }}>
          <TextField
            id="body"
            multiline
            placeholder={formatMessage({ id: 'compose.placeholder' })}
            rows={3}
            value={body}
            onChange={ev => setBody(ev.target.value)}
            onKeyDown={handleKeyPress}
          />
          <Box
            component="button"
            sx={{ position: 'absolute', top: 4, right: 4, color: 'grey.600', cursor: 'pointer' }}
            type="button"
            title={formatMessage({ id: 'compose.emoji' })}
            onClick={e => setEmojiAnchor(e.currentTarget)}
          >
            <FaFaceLaughBeam />
          </Box>
          <EmojiPicker anchorEl={emojiAnchor} onClose={() => setEmojiAnchor(null)} onEmojiSelect={onEmojiSelect} />
        </Box>
      </form>
      {poll && <PollForm poll={poll} setPoll={setPoll} />}
      <Box className="attachments" sx={{ display: 'flex', gap: 1 }}>
        {attachments.map((f, index) => (
          <Box sx={{ py: 1, position: 'relative' }} key={index}>
            <Box component="button" sx={{ position: 'absolute', bgcolor: 'grey.600', borderRadius: 1 }} onClick={() => removeFile(index)}>
              <FaXmark color={grey[200]} />
            </Box>
            <Box
              component="button"
              sx={{ position: 'absolute', right: 0, bgcolor: 'grey.600', borderRadius: 1 }}
              onClick={() => openDescription(index)}
            >
              <FaPencil color={grey[200]} />
            </Box>
            <Box component="img" src={f.preview_url} sx={{ borderRadius: 1.5, width: 80, height: 80 }} />
          </Box>
        ))}
      </Box>

      {attachments.length > 0 && (
        <div>
          <FormControlLabel control={<Checkbox id="sensitive" size="small" />} label={formatMessage({ id: 'compose.nsfw' })} />
        </div>
      )}

      <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', mt: 0.5, alignItems: 'center', height: 20 }}>
        <Box sx={{ ml: 0.5, display: 'flex', gap: 1.5 }}>
          <Box component="input" type="file" id="file" sx={{ display: 'none' }} ref={uploaderRef} onChange={fileChanged} />
          <IconButton size="small" onClick={selectFile} sx={actionButtonStyle} title={formatMessage({ id: 'compose.actions.attachment' })}>
            <FaPaperclip />
          </IconButton>
          <IconButton size="small" onClick={togglePoll} sx={actionButtonStyle} title={formatMessage({ id: 'compose.actions.poll' })}>
            <FaListCheck />
          </IconButton>
          <IconButton
            size="small"
            onClick={e => setVisibilityAnchor(e.currentTarget)}
            sx={actionButtonStyle}
            title={formatMessage({ id: 'compose.actions.visibility' })}
          >
            {visibilityIcon(visibility)}
          </IconButton>
          <Menu open={visibilityAnchor !== null} anchorEl={visibilityAnchor} onClose={() => setVisibilityAnchor(null)}>
            {visibilities.map(v => (
              <MenuItem
                key={v}
                selected={v === visibility}
                onClick={() => {
                  setVisibility(v)
                  setVisibilityAnchor(null)
                }}
              >
                <FormattedMessage id={`compose.visibility.${v}`} />
              </MenuItem>
            ))}
          </Menu>

          {cw ? (
            <IconButton size="small" className="theme-enabled" sx={{ lineHeight: '1rem', fontSize: '1rem' }} onClick={() => setCW(false)}>
              CW
            </IconButton>
          ) : (
            <IconButton
              size="small"
              sx={{ ...actionButtonStyle, lineHeight: '1rem' }}
              onClick={() => setCW(true)}
              title={formatMessage({ id: 'compose.actions.cw' })}
            >
              CW
            </IconButton>
          )}
        </Box>
        <Box sx={{ mr: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box component="span" sx={{ color: 'grey.400' }}>
            {remaining}
          </Box>
          <IconButton disabled={loading} onClick={post} size="small" title={formatMessage({ id: 'compose.actions.post' })}>
            <FaPaperPlane size="1rem" color={grey[600]} />
          </IconButton>
        </Box>
      </Box>
      <EditMedia media={editMedia} close={closeDescription} client={props.client} />
    </Box>
  )
}

const visibilityIcon = (visibility: Visibility) => {
  switch (visibility) {
    case 'public':
      return <FaGlobe />
    case 'unlisted':
      return <FaLockOpen />
    case 'private':
      return <FaLock />
    case 'direct':
      return <FaEnvelope />
    case 'local':
      return <FaUsers />
  }
}

const defaultPoll = () => ({
  options: ['', ''],
  expires_in: 86400,
  multiple: false
})

type PollProps = {
  poll: Poll
  setPoll: Dispatch<SetStateAction<Poll>>
}

const PollForm = (props: PollProps) => {
  const { formatMessage } = useIntl()

  const expiresList = [
    { label: formatMessage({ id: 'compose.poll.5min' }), value: 300 },
    { label: formatMessage({ id: 'compose.poll.30min' }), value: 1800 },
    { label: formatMessage({ id: 'compose.poll.1h' }), value: 3600 },
    { label: formatMessage({ id: 'compose.poll.6h' }), value: 21600 },
    { label: formatMessage({ id: 'compose.poll.1d' }), value: 86400 },
    { label: formatMessage({ id: 'compose.poll.3d' }), value: 259200 },
    { label: formatMessage({ id: 'compose.poll.7d' }), value: 604800 }
  ]

  const addOption = () => {
    props.setPoll(current =>
      Object.assign({}, current, {
        options: [...current.options, '']
      })
    )
  }

  const removeOption = (index: number) => {
    props.setPoll(current =>
      Object.assign({}, current, {
        options: current.options.filter((_, i) => i !== index)
      })
    )
  }

  const updateOption = (index: number, value: string) => {
    props.setPoll(current =>
      Object.assign({}, current, {
        options: current.options.map((original, i) => (i === index ? value : original))
      })
    )
  }

  const changeMultiple = (ev: ChangeEvent<HTMLInputElement>) => {
    props.setPoll(current =>
      Object.assign({}, current, {
        multiple: ev.target.checked
      })
    )
  }

  const changeExpire = (value: number) => {
    props.setPoll(current =>
      Object.assign({}, current, {
        expires_in: value
      })
    )
  }

  return (
    <Box sx={{ pt: 0.5 }}>
      {props.poll.options.map((option, index) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.5 }} key={index}>
          {props.poll.multiple ? <Checkbox disabled size="small" sx={{ p: 0.5 }} /> : <Radio disabled size="small" sx={{ p: 0.5 }} />}
          <TextField value={option} onChange={ev => updateOption(index, ev.target.value)} />
          <FaXmark color={grey[400]} style={{ cursor: 'pointer' }} onClick={() => removeOption(index)} />
        </Box>
      ))}
      <Box sx={{ display: 'flex', gap: 1.5, pt: 1 }}>
        <Button onClick={addOption} size="small" variant="outlined" sx={{ whiteSpace: 'nowrap' }}>
          <FormattedMessage id="compose.poll.add" />
        </Button>
        <TextField select id="expires" value={props.poll.expires_in} onChange={e => changeExpire(Number(e.target.value))}>
          {expiresList.map((expire, index) => (
            <MenuItem value={expire.value} key={index}>
              {expire.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Box sx={{ mt: 1 }}>
        <FormControlLabel
          control={<Switch checked={props.poll.multiple} onChange={changeMultiple} />}
          label={formatMessage({ id: 'compose.poll.multiple' })}
        />
      </Box>
    </Box>
  )
}
