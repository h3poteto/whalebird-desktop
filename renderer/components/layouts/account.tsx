import { CSSProperties, useContext, useEffect, useState } from 'react'
import { FaGear, FaIdCard, FaList, FaPlus, FaTrash } from 'react-icons/fa6'
import { Account, db } from '@/db'
import NewAccount from '@/components/accounts/New'
import Settings from '@/components/Settings'
import { useRouter } from 'next/router'
import { FormattedMessage, useIntl } from 'react-intl'
import { Context } from '@/provider/i18n'
import { useHotkeys } from 'react-hotkeys-hook'
import { Avatar, Badge, Box, IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material'
import { grey } from '@mui/material/colors'
import Thirdparty from '../Thirdparty'
import Lists from '../lists/Lists'
import { useUnreads } from '@/provider/unreads'
import { useAccounts } from '@/provider/accounts'
import { invoke } from '@/utils/invoke'
import generator from 'megalodon'

const defaultFontFamily = [
  'Apple-System',
  'Hiragino Kaku Gothic ProN',
  'Hiragino Sans GB',
  'Arial',
  'Helvetica',
  'PingFang SC',
  'Meiryo',
  'Microsoft YaHei',
  'STXihei',
  'sans-serif'
]

type LayoutProps = {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const [accounts, setAccounts] = useState<Array<Account>>([])
  const [openNewModal, setOpenNewModal] = useState(false)
  const [openSettings, setOpenSettings] = useState(false)
  const [openThirdparty, setOpenThirdparty] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({})
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(null)
  const [accountMenu, setAccountMenu] = useState<{ anchor: HTMLElement; account: Account } | null>(null)
  const [listsAccount, setListsAccount] = useState<Account | null>(null)
  const [theme, setTheme] = useState('theme-blue')

  const { switchLang } = useContext(Context)
  const router = useRouter()
  const { formatMessage } = useIntl()
  const { unreads } = useUnreads()
  const { addAccount, removeAccount, removeAll } = useAccounts()

  for (let i = 1; i < 9; i++) {
    useHotkeys(`mod+${i}`, () => {
      const acct = accounts[i - 1]
      if (acct && acct.id) {
        router.push(`/accounts/${acct.id}`)
      }
    })
  }

  useEffect(() => {
    loadSettings()
    const fn = async () => {
      const acct = await db.accounts.toArray()
      setAccounts(acct)
      acct.forEach(async account => {
        addAccount(account)
        const cli = generator(account.sns, account.url, account.access_token, 'Whalebird')
        const a = await cli.verifyAccountCredentials()
        await db.accounts.update(account.id, { avatar: a.data.avatar })
      })
    }
    fn()

    return () => {
      removeAll()
    }
  }, [])

  const closeNewModal = async () => {
    const acct = await db.accounts.toArray()
    setAccounts(acct)
    setOpenNewModal(false)
    if (acct.length > 0 && !router.query.id) {
      router.push(`/accounts/${acct[0].id}`)
    }
  }

  const openAccount = (id: number) => {
    router.push(`/accounts/${id}`)
  }

  const openContextMenu = (account: Account, e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault()
    setAccountMenu({ anchor: e.currentTarget, account })
  }

  const deleteAccount = async (account: Account) => {
    setAccountMenu(null)
    removeAccount(account)
    await db.accounts.delete(account.id)
    const acct = await db.accounts.toArray()
    setAccounts(acct)
    if (acct.length === 0) {
      router.push('/')
    }
  }

  const isSelected = (id: number) => id === parseInt(router.query.id as string)

  const loadSettings = () => {
    if (typeof localStorage !== 'undefined') {
      const lang = localStorage.getItem('language')
      switchLang(lang)
      const fontSize = localStorage.getItem('fontSize')
      if (parseInt(fontSize)) {
        setStyle({
          fontSize: `${fontSize}px`
        })
      }
      const fontFamily = localStorage.getItem('fontFamily')
      if (fontFamily) {
        setStyle({
          fontFamily: [fontFamily]
            .concat(defaultFontFamily)
            .filter(f => f !== null)
            .join(',')
        })
      }
      const t = localStorage.getItem('theme')
      if (t && t.length > 0) {
        setTheme(t)
      }
      const proxyMode = localStorage.getItem('proxyMode')
      const proxyProtocol = localStorage.getItem('proxyProtocol')
      const proxyHost = localStorage.getItem('proxyHost')
      const proxyPort = localStorage.getItem('proxyPort')
      invoke('set-proxy', { mode: proxyMode, protocol: proxyProtocol, host: proxyHost, port: proxyPort })
    }
  }

  return (
    <Box className={`app ${theme}`} sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }} style={style}>
      <Box
        component="main"
        sx={{
          display: 'flex',
          width: '100%',
          boxSizing: 'border-box',
          my: 0,
          mx: 'auto',
          minHeight: '100vh',
          bgcolor: 'background.default'
        }}
      >
        <Box
          component="aside"
          className="theme-account-bg"
          sx={{ width: 64, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
        >
          <div>
            {accounts.map(account => (
              <Box
                key={account.id}
                className={isSelected(account.id) ? 'theme-bg' : undefined}
                sx={{ cursor: 'pointer', textAlign: 'center' }}
              >
                <Badge sx={{ mt: 0.5 }} color="success" variant="dot" overlap="circular" invisible={!(unreads[account.id.toString()] > 0)}>
                  <Avatar
                    alt={account.domain}
                    src={account.avatar}
                    title={`${account.username}@${account.domain}`}
                    aria-label={`${account.username}@${account.domain}`}
                    sx={{ m: 0.5 }}
                    onClick={() => openAccount(account.id)}
                    onContextMenu={e => openContextMenu(account, e)}
                  />
                </Badge>
              </Box>
            ))}
            <Menu open={accountMenu !== null} anchorEl={accountMenu?.anchor} onClose={() => setAccountMenu(null)}>
              {accountMenu && accountMenu.account.sns !== 'pixelfed' && (
                <MenuItem
                  onClick={() => {
                    setListsAccount(accountMenu.account)
                    setAccountMenu(null)
                  }}
                >
                  <ListItemIcon>
                    <FaList />
                  </ListItemIcon>
                  <FormattedMessage id="accounts.lists" />
                </MenuItem>
              )}
              <MenuItem onClick={() => deleteAccount(accountMenu.account)}>
                <ListItemIcon>
                  <FaTrash />
                </ListItemIcon>
                <FormattedMessage id="accounts.remove" />
              </MenuItem>
            </Menu>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <IconButton
                size="large"
                onClick={() => setOpenNewModal(true)}
                title={formatMessage({ id: 'accounts.new.title' })}
                aria-label={formatMessage({ id: 'accounts.new.title' })}
              >
                <FaPlus size="1.25rem" color={grey[400]} />
              </IconButton>
            </Box>
            <NewAccount opened={openNewModal} close={closeNewModal} />
          </div>
          <Box className="settings" sx={{ color: 'grey.400', display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 1 }}>
            <IconButton
              size="large"
              title={formatMessage({ id: 'settings.title' })}
              aria-label={formatMessage({ id: 'settings.title' })}
              onClick={e => setSettingsAnchor(e.currentTarget)}
            >
              <FaGear size="1.25rem" color={grey[400]} />
            </IconButton>
            <Menu open={settingsAnchor !== null} anchorEl={settingsAnchor} onClose={() => setSettingsAnchor(null)}>
              <MenuItem
                onClick={() => {
                  setOpenSettings(true)
                  setSettingsAnchor(null)
                }}
              >
                <ListItemIcon>
                  <FaGear />
                </ListItemIcon>
                <FormattedMessage id="settings.title" />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setOpenThirdparty(true)
                  setSettingsAnchor(null)
                }}
              >
                <ListItemIcon>
                  <FaIdCard />
                </ListItemIcon>
                <FormattedMessage id="thirdparty.title" />
              </MenuItem>
            </Menu>
          </Box>
        </Box>
        {children}
        <Settings opened={openSettings} close={() => setOpenSettings(false)} reloadSettings={loadSettings} />
        <Thirdparty opened={openThirdparty} close={() => setOpenThirdparty(false)} />
        {listsAccount && <Lists account={listsAccount} close={() => setListsAccount(null)} />}
      </Box>
    </Box>
  )
}
