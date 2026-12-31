import { Box } from '@mui/material'
import { useRouter } from 'next/router'
import { HTMLAttributes, useEffect, useState } from 'react'
import { FaChevronLeft, FaUserPlus, FaUserXmark, FaX } from 'react-icons/fa6'
import Thread from './Thread'
import { Entity, MegalodonInterface } from 'megalodon'
import Reply from './Reply'
import Profile from './Profile'
import Tag from './Tag'
import { Account } from '@/db'
import { useIntl } from 'react-intl'
import { useTimelines } from '../layouts/timelines'

type Props = {
  client: MegalodonInterface
  account: Account
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
} & HTMLAttributes<HTMLElement>

export default function Detail(props: Props) {
  const [target, setTarget] = useState<'status' | 'reply' | 'profile' | 'tag' | null>(null)
  const router = useRouter()
  const { formatMessage } = useIntl()
  const [tagFollowing, setTagFollowing] = useState(false)
  const { reloadMenu } = useTimelines()

  useEffect(() => {
    if (router.query.status_id) {
      setTarget('status')
    } else if (router.query.reply_target_id) {
      setTarget('reply')
    } else if (router.query.user_id) {
      setTarget('profile')
    } else if (router.query.tag) {
      setTarget('tag')
    } else {
      setTarget(null)
    }
  }, [router.query])

  useEffect(() => {
    if (router.query.tag) {
      refreshFollowing(router.query.tag as string)
    } else {
      setTagFollowing(false)
    }
  }, [router.query.tag])

  const refreshFollowing = async (tag: string) => {
    const res = await props.client.getTag(tag)
    if (res.data.following) {
      setTagFollowing(true)
    } else {
      setTagFollowing(false)
    }
  }

  const back = () => {
    router.back()
  }

  const close = () => {
    router.push({ query: { id: router.query.id, timeline: router.query.timeline } })
  }

  const followTag = async (tag: string) => {
    await props.client.followTag(tag)
    await refreshFollowing(tag)
    await reloadMenu()
  }

  const unfollowTag = async (tag: string) => {
    await props.client.unfollowTag(tag)
    await refreshFollowing(tag)
    await reloadMenu()
  }

  return (
    <>
      {target && (
        <div className={props.className} style={props.style}>
          <Box
            className="theme-bg-secondary"
            sx={{ color: 'grey.200', display: 'flex', justifyContent: 'space-between', p: 1, alignItems: 'center', height: 44 }}
          >
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Box component="button" sx={{ fontSize: '1.125rem', lineHeight: '1.75rem' }} title={formatMessage({ id: 'detail.back' })}>
                <FaChevronLeft onClick={back} />
              </Box>
              {target === 'tag' && `#${router.query.tag}`}
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {target === 'tag' && (
                <>
                  {tagFollowing ? (
                    <Box
                      component="button"
                      sx={{ fontSize: '1.125rem', lineHeight: '1.75rem', mr: 2 }}
                      title={formatMessage({ id: 'detail.unfollow_tag' })}
                      onClick={() => unfollowTag(router.query.tag as string)}
                    >
                      <FaUserXmark />
                    </Box>
                  ) : (
                    <Box
                      component="button"
                      sx={{ fontSize: '1.125rem', lineHeight: '1.75rem', mr: 2 }}
                      title={formatMessage({ id: 'detail.follow_tag' })}
                      onClick={() => followTag(router.query.tag as string)}
                    >
                      <FaUserPlus />
                    </Box>
                  )}
                </>
              )}

              <Box component="button" sx={{ fontSize: '1.125rem', lineHeight: '1.75rem' }} title={formatMessage({ id: 'detail.close' })}>
                <FaX onClick={close} />
              </Box>
            </Box>
          </Box>
          {target === 'status' && (
            <Thread
              client={props.client}
              account={props.account}
              status_id={router.query.status_id as string}
              openMedia={props.openMedia}
            />
          )}
          {target === 'reply' && (
            <Reply
              client={props.client}
              account={props.account}
              status_id={router.query.reply_target_id as string}
              openMedia={props.openMedia}
            />
          )}
          {target === 'profile' && (
            <Profile client={props.client} account={props.account} user_id={router.query.user_id as string} openMedia={props.openMedia} />
          )}
          {target === 'tag' && (
            <Tag client={props.client} account={props.account} tag={router.query.tag as string} openMedia={props.openMedia} />
          )}
        </div>
      )}
    </>
  )
}
