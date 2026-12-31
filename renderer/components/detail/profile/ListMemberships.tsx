import {
  Alert,
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Typography
} from '@mui/material'
import { Entity, MegalodonInterface } from 'megalodon'
import { useEffect, useState } from 'react'
import { FaXmark } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'

type Props = {
  open: boolean
  close: () => void
  user: Entity.Account
  client: MegalodonInterface
}

export default function ListMemberships(props: Props) {
  const [lists, setLists] = useState<Array<Entity.List>>([])
  const [joinedListIds, setJoinedListIds] = useState<Array<string>>([])
  const [updatingListIds, setUpdatingListIds] = useState<Array<string>>([])
  const [loading, setLoading] = useState(true)
  const { formatMessage } = useIntl()
  const [errorId, setErrorId] = useState<string | null>(null)

  useEffect(() => {
    if (!props.open) return
    let canceled = false

    const load = async () => {
      setLists([])
      setJoinedListIds([])
      setErrorId(null)
      setLoading(true)
      try {
        const allLists = (await props.client.getLists()).data
        const joinedLists = allLists.length > 0 ? (await props.client.getAccountLists(props.user.id)).data : []
        if (canceled) return
        setLists(allLists.sort((a, b) => a.title.localeCompare(b.title)))
        setJoinedListIds(joinedLists.map(list => list.id))
      } catch (err) {
        console.error(err)
        if (!canceled) setErrorId('list_memberships.load_failed')
      } finally {
        if (!canceled) setLoading(false)
      }
    }
    load()

    return () => {
      canceled = true
    }
  }, [props.open, props.user.id, props.client])

  const toggle = async (listId: string, join: boolean) => {
    setErrorId(null)
    setUpdatingListIds(current => [...current, listId])
    try {
      if (join) {
        await props.client.addAccountsToList(listId, [props.user.id])
        setJoinedListIds(current => [...current, listId])
      } else {
        await props.client.deleteAccountsFromList(listId, [props.user.id])
        setJoinedListIds(current => current.filter(id => id !== listId))
      }
    } catch (err) {
      console.error(err)
      setErrorId(join ? 'list_memberships.add_failed' : 'list_memberships.remove_failed')
    } finally {
      setUpdatingListIds(current => current.filter(id => id !== listId))
    }
  }

  return (
    <Dialog open={props.open} onClose={props.close} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography component="span" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          <FormattedMessage id="list_memberships.title" values={{ user: `@${props.user.acct}` }} />
        </Typography>
        <IconButton size="small" title={formatMessage({ id: 'list_memberships.close' })} onClick={props.close}>
          <FaXmark />
        </IconButton>
      </DialogTitle>
      <DialogContent className="timeline-scrollable" dividers>
        {errorId && (
          <Alert severity="error" sx={{ mb: 1 }}>
            <FormattedMessage id={errorId} />
          </Alert>
        )}
        {!loading && !errorId && lists.length === 0 && (
          <Typography color="textSecondary" align="center" sx={{ py: 3 }}>
            <FormattedMessage id="list_memberships.empty" />
          </Typography>
        )}
        <List disablePadding>
          {loading &&
            [0, 1, 2].map(row => (
              <ListItem key={row}>
                <ListItemIcon>
                  <Skeleton variant="rounded" width={20} height={20} />
                </ListItemIcon>
                <ListItemText primary={<Skeleton width="60%" />} />
              </ListItem>
            ))}
          {lists.map(list => {
            const joined = joinedListIds.includes(list.id)
            const labelId = `list-membership-${list.id}`
            return (
              <ListItem key={list.id} disablePadding>
                <ListItemButton
                  role={undefined}
                  dense
                  disabled={updatingListIds.includes(list.id)}
                  onClick={() => toggle(list.id, !joined)}
                >
                  <ListItemIcon>
                    <Checkbox
                      edge="start"
                      checked={joined}
                      tabIndex={-1}
                      disableRipple
                      slotProps={{ input: { 'aria-labelledby': labelId } }}
                    />
                  </ListItemIcon>
                  <ListItemText id={labelId} primary={list.title} sx={{ overflowWrap: 'anywhere' }} />
                </ListItemButton>
              </ListItem>
            )
          })}
        </List>
      </DialogContent>
    </Dialog>
  )
}
