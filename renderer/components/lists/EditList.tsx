import { Account } from '@/db'
import { useLists } from '@/provider/lists'
import emojify from '@/utils/emojify'
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  TextField,
  Typography
} from '@mui/material'
import generator, { Entity } from 'megalodon'
import { useRouter } from 'next/router'
import parse from 'parse-link-header'
import { FormEvent, useEffect, useMemo, useState } from 'react'
import { FaArrowLeft, FaPlus, FaTrash, FaXmark } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'

const MEMBERS_PER_PAGE = 40
const SEARCH_RESULTS_COUNT = 20

type Props = {
  account: Account
  list: Entity.List
  back: () => void
  close: () => void
}

export default function EditList(props: Props) {
  const { updateList, deleteList } = useLists()
  const router = useRouter()
  const { formatMessage } = useIntl()
  const client = useMemo(
    () => generator(props.account.sns, props.account.url, props.account.access_token, 'Whalebird'),
    [props.account]
  )

  const [errorId, setErrorId] = useState<string | null>(null)
  const [title, setTitle] = useState(props.list.title)
  const [saving, setSaving] = useState(false)
  const [members, setMembers] = useState<Array<Entity.Account>>([])
  const [nextMaxId, setNextMaxId] = useState<string | null>(null)
  const [loadingMembers, setLoadingMembers] = useState(true)
  const [updatingUserIds, setUpdatingUserIds] = useState<Array<string>>([])
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<Array<Entity.Account> | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchMembers = async (maxId?: string) => {
    const res = await client.getAccountsInList(props.list.id, { limit: MEMBERS_PER_PAGE, max_id: maxId })
    return { users: res.data, nextMaxId: parse(res.headers?.link)?.next?.max_id ?? null }
  }

  useEffect(() => {
    let canceled = false

    const load = async () => {
      setLoadingMembers(true)
      try {
        const page = await fetchMembers()
        if (canceled) return
        setMembers(page.users)
        setNextMaxId(page.nextMaxId)
      } catch (err) {
        console.error(err)
        if (!canceled) setErrorId('lists.load_members_failed')
      } finally {
        if (!canceled) setLoadingMembers(false)
      }
    }
    load()

    return () => {
      canceled = true
    }
  }, [client, props.list.id])

  const loadMoreMembers = async () => {
    setErrorId(null)
    setLoadingMembers(true)
    try {
      const page = await fetchMembers(nextMaxId)
      setMembers(current => [...current, ...page.users.filter(user => !current.some(member => member.id === user.id))])
      setNextMaxId(page.nextMaxId)
    } catch (err) {
      console.error(err)
      setErrorId('lists.load_members_failed')
    } finally {
      setLoadingMembers(false)
    }
  }

  const newTitle = title.trim()
  const canSave = !saving && newTitle.length > 0 && newTitle !== props.list.title

  const saveTitle = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    setErrorId(null)
    setSaving(true)
    try {
      await updateList(props.account, props.list.id, newTitle)
      setTitle(newTitle)
    } catch (err) {
      console.error(err)
      setErrorId('lists.update_failed')
    } finally {
      setSaving(false)
    }
  }

  const search = async (e: FormEvent) => {
    e.preventDefault()
    const trimmedQuery = query.trim()
    if (searching || trimmedQuery.length === 0) return
    setErrorId(null)
    setSearching(true)
    try {
      const res = await client.searchAccount(trimmedQuery, { following: true, limit: SEARCH_RESULTS_COUNT })
      setSearchResults(res.data)
    } catch (err) {
      console.error(err)
      setErrorId('lists.search_failed')
    } finally {
      setSearching(false)
    }
  }

  const updateMember = async (user: Entity.Account, join: boolean) => {
    setErrorId(null)
    setUpdatingUserIds(current => [...current, user.id])
    try {
      if (join) {
        await client.addAccountsToList(props.list.id, [user.id])
        setMembers(current => [user, ...current.filter(member => member.id !== user.id)])
      } else {
        await client.deleteAccountsFromList(props.list.id, [user.id])
        setMembers(current => current.filter(member => member.id !== user.id))
      }
    } catch (err) {
      console.error(err)
      setErrorId(join ? 'lists.add_member_failed' : 'lists.remove_member_failed')
    } finally {
      setUpdatingUserIds(current => current.filter(id => id !== user.id))
    }
  }

  const submitDelete = async () => {
    setErrorId(null)
    setDeleting(true)
    try {
      await deleteList(props.account, props.list.id)
      const deletedTimeline = `list_${props.list.id}`
      const lastTimelineKey = `${props.account.id}_lastTimeline`
      if (localStorage.getItem(lastTimelineKey) === deletedTimeline) localStorage.removeItem(lastTimelineKey)
      if (router.query.id === props.account.id.toString() && router.query.timeline === deletedTimeline) {
        router.push(`/accounts/${props.account.id}/home`)
      }
      props.back()
    } catch (err) {
      console.error(err)
      setErrorId('lists.delete_failed')
      setDeleting(false)
    }
  }

  const userRow = (user: Entity.Account, action: React.ReactNode) => (
    <ListItem key={user.id} disableGutters secondaryAction={action}>
      <ListItemAvatar>
        <Avatar src={user.avatar} />
      </ListItemAvatar>
      <ListItemText
        primary={<span dangerouslySetInnerHTML={{ __html: emojify(user.display_name || user.username, user.emojis) }} />}
        secondary={`@${user.acct}`}
        sx={{ overflowWrap: 'anywhere' }}
      />
    </ListItem>
  )

  const memberButton = (user: Entity.Account, join: boolean) => {
    const label = formatMessage({ id: join ? 'lists.add_member' : 'lists.remove_member' })
    return (
      <IconButton
        edge="end"
        size="small"
        title={label}
        aria-label={label}
        disabled={updatingUserIds.includes(user.id)}
        onClick={() => updateMember(user, join)}
      >
        {join ? <FaPlus /> : <FaXmark />}
      </IconButton>
    )
  }

  return (
    <>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton
          edge="start"
          size="small"
          title={formatMessage({ id: 'lists.back' })}
          aria-label={formatMessage({ id: 'lists.back' })}
          onClick={props.back}
        >
          <FaArrowLeft />
        </IconButton>
        <Typography component="span" variant="h6" sx={{ flexGrow: 1, overflowWrap: 'anywhere' }}>
          <FormattedMessage id="lists.edit_title" values={{ title: props.list.title }} />
        </Typography>
        <IconButton size="small" title={formatMessage({ id: 'lists.close' })} onClick={props.close}>
          <FaXmark />
        </IconButton>
      </DialogTitle>
      {errorId && (
        <Alert severity="error" square>
          <FormattedMessage id={errorId} />
        </Alert>
      )}
      <DialogContent className="timeline-scrollable" dividers>
        <Box component="form" onSubmit={saveTitle} sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            size="small"
            label={formatMessage({ id: 'lists.name' })}
            value={title}
            disabled={saving}
            onChange={e => setTitle(e.target.value)}
          />
          <Button type="submit" variant="contained" disabled={!canSave}>
            <FormattedMessage id="lists.save" />
          </Button>
        </Box>

        <Box component="form" onSubmit={search} sx={{ display: 'flex', gap: 1, mt: 3 }}>
          <TextField
            fullWidth
            size="small"
            label={formatMessage({ id: 'lists.search_users' })}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <Button type="submit" disabled={searching || query.trim().length === 0}>
            <FormattedMessage id="lists.search" />
          </Button>
        </Box>
        {searchResults?.length === 0 && (
          <Typography color="textSecondary" align="center" sx={{ py: 2 }}>
            <FormattedMessage id="lists.no_users_found" />
          </Typography>
        )}
        {searchResults?.length > 0 && (
          <List disablePadding>
            {searchResults.map(user => userRow(user, members.some(member => member.id === user.id) ? null : memberButton(user, true)))}
          </List>
        )}

        <Typography variant="subtitle2" sx={{ mt: 3 }}>
          <FormattedMessage id="lists.members" />
        </Typography>
        {!loadingMembers && !errorId && members.length === 0 && (
          <Typography color="textSecondary" align="center" sx={{ py: 2 }}>
            <FormattedMessage id="lists.no_members" />
          </Typography>
        )}
        <List disablePadding>{members.map(user => userRow(user, memberButton(user, false)))}</List>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {loadingMembers ? (
            <CircularProgress size={24} sx={{ my: 1 }} />
          ) : (
            nextMaxId && (
              <Button onClick={loadMoreMembers}>
                <FormattedMessage id="lists.load_more" />
              </Button>
            )
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        {confirmingDelete ? (
          <>
            <Typography sx={{ flexGrow: 1, pl: 1 }}>
              <FormattedMessage id="lists.delete_confirm" />
            </Typography>
            <Button disabled={deleting} onClick={() => setConfirmingDelete(false)}>
              <FormattedMessage id="lists.cancel" />
            </Button>
            <Button color="error" variant="contained" disabled={deleting} onClick={submitDelete}>
              <FormattedMessage id="lists.delete" />
            </Button>
          </>
        ) : (
          <Button color="error" startIcon={<FaTrash />} onClick={() => setConfirmingDelete(true)}>
            <FormattedMessage id="lists.delete_list" />
          </Button>
        )}
      </DialogActions>
    </>
  )
}
