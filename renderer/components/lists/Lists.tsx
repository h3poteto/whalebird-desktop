import { Account } from '@/db'
import { useLists } from '@/provider/lists'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Skeleton,
  TextField,
  Typography
} from '@mui/material'
import { FormEvent, useEffect, useState } from 'react'
import { FaList, FaPen, FaPlus, FaXmark } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'
import EditList from './EditList'

type Props = {
  account: Account
  close: () => void
}

export default function Lists(props: Props) {
  const { lists: listsByAccount, reloadLists, createList } = useLists()
  const lists = listsByAccount[props.account.id] ?? []
  const [loading, setLoading] = useState(true)
  const [errorId, setErrorId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingListId, setEditingListId] = useState<string | null>(null)
  const editingList = lists.find(list => list.id === editingListId)
  const { formatMessage } = useIntl()

  useEffect(() => {
    let canceled = false

    const load = async () => {
      setErrorId(null)
      setLoading(true)
      try {
        await reloadLists(props.account)
      } catch (err) {
        console.error(err)
        if (!canceled) setErrorId('lists.load_failed')
      } finally {
        if (!canceled) setLoading(false)
      }
    }
    load()

    return () => {
      canceled = true
    }
  }, [props.account])

  const closeForm = () => {
    setAdding(false)
    setNewTitle('')
    setErrorId(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim()
    if (creating || title.length === 0) return
    setErrorId(null)
    setCreating(true)
    try {
      await createList(props.account, title)
      closeForm()
    } catch (err) {
      console.error(err)
      setErrorId('lists.create_failed')
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (listId: string) => {
    closeForm()
    setEditingListId(listId)
  }

  if (editingList) {
    return (
      <Dialog open onClose={props.close} maxWidth="xs" fullWidth>
        <EditList account={props.account} list={editingList} back={() => setEditingListId(null)} close={props.close} />
      </Dialog>
    )
  }

  return (
    <Dialog open onClose={props.close} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography component="span" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          <FormattedMessage id="lists.title" values={{ user: `@${props.account.username}@${props.account.domain}` }} />
        </Typography>
        <IconButton size="small" title={formatMessage({ id: 'lists.close' })} onClick={props.close}>
          <FaXmark />
        </IconButton>
      </DialogTitle>
      <DialogContent className="timeline-scrollable" dividers>
        {errorId && (
          <Alert severity="error">
            <FormattedMessage id={errorId} />
          </Alert>
        )}
        {!loading && !errorId && lists.length === 0 && (
          <Typography color="textSecondary" align="center" sx={{ py: 3 }}>
            <FormattedMessage id="lists.empty" />
          </Typography>
        )}
        <List disablePadding>
          {loading &&
            [0, 1, 2].map(row => (
              <ListItem key={row}>
                <ListItemIcon sx={{ minWidth: 0, mr: 2 }}>
                  <Skeleton variant="rounded" width="1em" height="1em" />
                </ListItemIcon>
                <ListItemText primary={<Skeleton width="60%" />} />
              </ListItem>
            ))}
          {!loading &&
            lists.map(list => (
              <ListItem
                key={list.id}
                secondaryAction={
                  <IconButton
                    edge="end"
                    size="small"
                    title={formatMessage({ id: 'lists.edit' })}
                    aria-label={formatMessage({ id: 'lists.edit' })}
                    onClick={() => openEdit(list.id)}
                  >
                    <FaPen />
                  </IconButton>
                }
              >
                <ListItemIcon sx={{ minWidth: 0, mr: 2 }}>
                  <FaList />
                </ListItemIcon>
                <ListItemText primary={list.title} sx={{ overflowWrap: 'anywhere' }} />
              </ListItem>
            ))}
        </List>
      </DialogContent>
      {adding ? (
        <form onSubmit={submit}>
          <DialogActions>
            <TextField
              autoFocus
              fullWidth
              size="small"
              label={formatMessage({ id: 'lists.name' })}
              value={newTitle}
              disabled={creating}
              onChange={e => setNewTitle(e.target.value)}
            />
            <Button type="button" disabled={creating} onClick={closeForm}>
              <FormattedMessage id="lists.cancel" />
            </Button>
            <Button type="submit" variant="contained" disabled={creating || newTitle.trim().length === 0}>
              <FormattedMessage id="lists.create" />
            </Button>
          </DialogActions>
        </form>
      ) : (
        <DialogActions>
          <Button startIcon={<FaPlus />} disabled={loading || errorId !== null} onClick={() => setAdding(true)}>
            <FormattedMessage id="lists.add" />
          </Button>
        </DialogActions>
      )}
    </Dialog>
  )
}
