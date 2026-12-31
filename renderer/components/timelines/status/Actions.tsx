import { Entity, MegalodonInterface } from 'megalodon'
import { useRouter } from 'next/router'
import { FaBookmark, FaEllipsis, FaFaceLaughBeam, FaReply, FaRetweet, FaStar } from 'react-icons/fa6'
import EmojiPicker from '@/components/EmojiPicker'
import { Account } from '@/db'
import { FormattedMessage, useIntl } from 'react-intl'
import { IconButton, Menu, MenuItem } from '@mui/material'
import { useState } from 'react'
import { invoke } from '@/utils/invoke'

type Props = {
  status: Entity.Status
  account: Account
  client: MegalodonInterface
  onRefresh: () => void
}

export default function Actions(props: Props) {
  const [detailAnchor, setDetailAnchor] = useState<HTMLElement | null>(null)
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null)
  const router = useRouter()
  const { formatMessage } = useIntl()

  const reply = async () => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, reply_target_id: props.status.id, detail: true } })
  }

  const reblog = async () => {
    if (props.status.reblogged) {
      await props.client.unreblogStatus(props.status.id)
    } else {
      await props.client.reblogStatus(props.status.id)
    }
    props.onRefresh()
  }

  const favourite = async () => {
    if (props.status.favourited) {
      await props.client.unfavouriteStatus(props.status.id)
    } else {
      await props.client.favouriteStatus(props.status.id)
    }
    props.onRefresh()
  }

  const bookmark = async () => {
    if (props.status.bookmarked) {
      await props.client.unbookmarkStatus(props.status.id)
    } else {
      await props.client.bookmarkStatus(props.status.id)
    }
    props.onRefresh()
  }

  const onEmojiSelect = async emoji => {
    await props.client.createEmojiReaction(props.status.id, emoji.native)
    setEmojiAnchor(null)
    props.onRefresh()
  }

  const original = () => {
    setDetailAnchor(null)
    invoke('open-browser', props.status.url)
  }

  const report = () => {
    setDetailAnchor(null)
    router.push({ query: { id: router.query.id, timeline: router.query.timeline, report_target_id: props.status.id, modal: true } })
  }

  return (
    <div className="flex gap-2">
      <IconButton
        size="small"
        onClick={reply}
        className="text-gray-400 text-base hover:text-gray-600"
        title={formatMessage({ id: 'timeline.status.actions.reply' })}
      >
        <FaReply className="w-4" />
      </IconButton>
      <IconButton
        size="small"
        onClick={reblog}
        className={`${retweetColor(props.status)} text-base hover:text-gray-600`}
        title={formatMessage({ id: 'timeline.status.actions.reblog' })}
      >
        <FaRetweet className="w-4" />
      </IconButton>
      <IconButton
        size="small"
        onClick={favourite}
        className={`${favouriteColor(props.status)} text-base hover:text-gray-600`}
        title={formatMessage({ id: 'timeline.status.actions.favourite' })}
      >
        <FaStar className="w-4" />
      </IconButton>
      <IconButton
        size="small"
        onClick={bookmark}
        className={`${bookmarkColor(props.status)} text-base hover:text-gray-600`}
        title={formatMessage({ id: 'timeline.status.actions.bookmark' })}
      >
        <FaBookmark className="w-4" />
      </IconButton>
      {props.account.sns !== 'mastodon' && (
        <>
          <IconButton
            size="small"
            onClick={e => setEmojiAnchor(e.currentTarget)}
            className="text-gray-400 hover:text-gray-600 text-base"
            title={formatMessage({ id: 'timeline.status.actions.emoji_reaction' })}
          >
            <FaFaceLaughBeam />
          </IconButton>
          <EmojiPicker anchorEl={emojiAnchor} onClose={() => setEmojiAnchor(null)} onEmojiSelect={onEmojiSelect} />
        </>
      )}

      <IconButton
        size="small"
        onClick={e => setDetailAnchor(e.currentTarget)}
        className="text-gray-400 hover:text-gray-600 text-base"
        title={formatMessage({ id: 'timeline.status.actions.detail' })}
      >
        <FaEllipsis className="w-4" />
      </IconButton>
      <Menu open={detailAnchor !== null} anchorEl={detailAnchor} onClose={() => setDetailAnchor(null)}>
        <MenuItem onClick={original}>
          <FormattedMessage id="timeline.status.open_original" />
        </MenuItem>
        <MenuItem onClick={report}>
          <FormattedMessage id="timeline.status.report" values={{ user: `@${props.status.account.acct}` }} />
        </MenuItem>
      </Menu>
    </div>
  )
}

const retweetColor = (status: Entity.Status) => {
  if (status.reblogged) {
    return 'text-blue-600'
  } else {
    return 'text-gray-400'
  }
}

const favouriteColor = (status: Entity.Status) => {
  if (status.favourited) {
    return 'text-orange-400'
  } else {
    return 'text-gray-400'
  }
}

const bookmarkColor = (status: Entity.Status) => {
  if (status.bookmarked) {
    return 'text-red-500'
  } else {
    return 'text-gray-400'
  }
}
