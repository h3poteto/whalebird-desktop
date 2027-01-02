import emojify from '@/utils/emojify'
import { Entity, MegalodonInterface } from 'megalodon'
import { MouseEventHandler, useEffect, useState } from 'react'
import { FaEllipsisVertical } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'
import Timeline from './profile/Timeline'
import Followings from './profile/Followings'
import Followers from './profile/Followers'
import ListMemberships from './profile/ListMemberships'
import { findLink } from '@/utils/statusParser'
import { Account } from '@/db'
import { Avatar, Box, Button, IconButton, Menu, MenuItem, Tab, Tabs } from '@mui/material'
import { domainFromAcct } from '@/utils/domain'
import { invoke } from '@/utils/invoke'

type Props = {
  client: MegalodonInterface
  account: Account
  user_id: string
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
}

export default function Profile(props: Props) {
  const [user, setUser] = useState<Entity.Account | null>(null)
  const [relationship, setRelationship] = useState<Entity.Relationship | null>(null)
  const [detailAnchor, setDetailAnchor] = useState<HTMLElement | null>(null)
  const [activeTab, setActiveTab] = useState('timeline')
  const [domain, setDomain] = useState<string | null>(null)
  const [openListMemberships, setOpenListMemberships] = useState(false)
  const { formatMessage } = useIntl()

  useEffect(() => {
    const f = async () => {
      if (props.user_id) {
        const res = await props.client.getAccount(props.user_id)
        setUser(res.data)
        setDomain(domainFromAcct(res.data.acct))
        await refresh()
      }
    }
    f()
  }, [props.user_id, props.client])

  const refresh = async () => {
    const rel = await props.client.getRelationship(props.user_id)
    setRelationship(rel.data)
  }

  const follow = async (id: string) => {
    const rel = await props.client.followAccount(id)
    setRelationship(rel.data)
  }

  const unfollow = async (id: string) => {
    const rel = await props.client.unfollowAccount(id)
    setRelationship(rel.data)
  }

  const openOriginal = async (url: string) => {
    invoke('open-browser', url)
  }

  const block = async () => {
    if (user) {
      await props.client.blockAccount(user.id)
      await refresh()
    }
  }

  const unblock = async () => {
    if (user) {
      await props.client.unblockAccount(user.id)
      await refresh()
    }
  }

  const mute = async () => {
    if (user) {
      await props.client.muteAccount(user.id, false)
      await refresh()
    }
  }

  const unmute = async () => {
    if (user) {
      await props.client.unmuteAccount(user.id)
      await refresh()
    }
  }

  const blockDomain = async () => {
    if (user && domain) {
      await props.client.blockDomain(domain)
      await refresh()
    }
  }

  const unblockDomain = async () => {
    if (user && domain) {
      await props.client.unblockDomain(domain)
      await refresh()
    }
  }

  const profileClicked: MouseEventHandler<HTMLDivElement> = async e => {
    const url = findLink(e.target as HTMLElement, 'profile')
    if (url) {
      invoke('open-browser', url)
      e.preventDefault()
      e.stopPropagation()
    }
  }

  return (
    <Box className="timeline-scrollable" sx={{ overflowY: 'auto', height: 'calc(100% - 50px)' }}>
      {user && relationship && (
        <>
          <Box className="header-image" sx={{ width: '100%', bgcolor: 'grey.100' }}>
            <Box
              component="img"
              src={user.header}
              sx={{ width: '100%', objectFit: 'cover', height: 160 }}
              alt={formatMessage({ id: 'profile.header' }, { user: user.username })}
            />
          </Box>
          <Box sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', mt: '-50px' }}>
              <Avatar
                src={user.avatar}
                variant="rounded"
                sx={{ width: 74, height: 74 }}
                alt={formatMessage({ id: 'profile.avatar' }, { user: user.username })}
              />
              <Box sx={{ display: 'flex', gap: 1 }}>
                {relationship.following ? (
                  <Button variant="contained" color="error" onClick={() => unfollow(user.id)}>
                    <FormattedMessage id="profile.unfollow" />
                  </Button>
                ) : (
                  <Button variant="contained" onClick={() => follow(user.id)}>
                    <FormattedMessage id="profile.follow" />
                  </Button>
                )}
                <IconButton
                  color="secondary"
                  title={formatMessage({ id: 'profile.detail' })}
                  onClick={e => setDetailAnchor(e.currentTarget)}
                >
                  <FaEllipsisVertical />
                </IconButton>
                <Menu open={detailAnchor !== null} anchorEl={detailAnchor} onClose={() => setDetailAnchor(null)}>
                  <MenuItem
                    onClick={() => {
                      openOriginal(user.url)
                      setDetailAnchor(null)
                    }}
                  >
                    <FormattedMessage id="profile.open_original" />
                  </MenuItem>
                  {props.account.sns !== 'pixelfed' && (
                    <MenuItem
                      onClick={() => {
                        setOpenListMemberships(true)
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.list_memberships" />
                    </MenuItem>
                  )}
                  {relationship.blocking ? (
                    <MenuItem
                      onClick={() => {
                        unblock()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.unblock" />
                    </MenuItem>
                  ) : (
                    <MenuItem
                      onClick={() => {
                        block()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.block" />
                    </MenuItem>
                  )}
                  {relationship.muting ? (
                    <MenuItem
                      onClick={() => {
                        unmute()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.unmute" />
                    </MenuItem>
                  ) : (
                    <MenuItem
                      onClick={() => {
                        mute()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.mute" />
                    </MenuItem>
                  )}
                  {relationship.domain_blocking ? (
                    <MenuItem
                      onClick={() => {
                        blockDomain()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.unblock_domain" values={{ server: domain }} />
                    </MenuItem>
                  ) : (
                    <MenuItem
                      onClick={() => {
                        unblockDomain()
                        setDetailAnchor(null)
                      }}
                    >
                      <FormattedMessage id="profile.block_domain" values={{ server: domain }} />
                    </MenuItem>
                  )}
                </Menu>
              </Box>
            </Box>
            <Box sx={{ pt: 2 }}>
              <Box
                sx={{ fontWeight: 700, color: 'content.primary' }}
                dangerouslySetInnerHTML={{ __html: emojify(user.display_name, user.emojis) }}
              />
              <Box sx={{ color: 'content.secondary' }}>@{user.acct}</Box>
              <Box className="raw-html profile" sx={{ mt: 2 }} onClick={profileClicked}>
                <Box
                  component="span"
                  dangerouslySetInnerHTML={{ __html: emojify(user.note, user.emojis) }}
                  sx={[
                    { overflow: 'hidden', wordBreak: 'break-all', color: 'grey.800' },
                    theme => theme.applyStyles('dark', { color: 'grey.400' })
                  ]}
                />
              </Box>
              <Box
                className="raw-html profile"
                sx={{ bgcolor: 'content.hover', overflow: 'hidden', wordBreak: 'break-all', mt: 1 }}
                onClick={profileClicked}
              >
                {user.fields.map((data, index) => (
                  <Box
                    component="dl"
                    key={index}
                    sx={[
                      { borderBottom: 1, px: 2, py: 1, borderColor: 'grey.200' },
                      theme => theme.applyStyles('dark', { borderColor: 'grey.600' })
                    ]}
                  >
                    <Box component="dt" sx={{ color: 'grey.500' }}>
                      {data.name}
                    </Box>
                    <Box
                      component="dd"
                      sx={[{ color: 'grey.700' }, theme => theme.applyStyles('dark', { color: 'grey.400' })]}
                      dangerouslySetInnerHTML={{ __html: emojify(data.value, user.emojis) }}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
          <div>
            <Tabs value={activeTab} onChange={(_, tab) => setActiveTab(tab)} variant="fullWidth">
              <Tab value="timeline" label={<FormattedMessage id="profile.timeline" />} />
              <Tab value="followings" label={<FormattedMessage id="profile.followings" />} />
              <Tab value="followers" label={<FormattedMessage id="profile.followers" />} />
            </Tabs>
            <Box sx={{ p: 2 }}>
              {activeTab === 'timeline' && (
                <Timeline client={props.client} account={props.account} user_id={props.user_id} openMedia={props.openMedia} />
              )}
              {activeTab === 'followings' && <Followings client={props.client} user_id={props.user_id} />}
              {activeTab === 'followers' && <Followers client={props.client} user_id={props.user_id} />}
            </Box>
          </div>
          <ListMemberships open={openListMemberships} close={() => setOpenListMemberships(false)} user={user} client={props.client} />
        </>
      )}
    </Box>
  )
}
