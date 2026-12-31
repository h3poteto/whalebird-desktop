import { CSSProperties, useContext, useEffect, useState } from 'react'
import { FaGear, FaIdCard, FaPlus, FaTrash } from 'react-icons/fa6'
import { Account, db } from '@/db'
import NewAccount from '@/components/accounts/New'
import Settings from '@/components/Settings'
import { useRouter } from 'next/router'
import { FormattedMessage, useIntl } from 'react-intl'
import { Context } from '@/provider/i18n'
import { useHotkeys } from 'react-hotkeys-hook'
import { Avatar, Badge, IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material'
import Thirdparty from '../Thirdparty'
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

  const selectedClassName = (id: number) => {
    if (id === parseInt(router.query.id as string)) {
      return 'theme-bg cursor-pointer text-center'
    } else {
      return 'cursor-pointer text-center'
    }
  }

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
    <div className={`app flex flex-col min-h-screen ${theme}`} style={style}>
      <main className="flex w-full box-border my-0 mx-auto min-h-screen bg-white dark:bg-gray-900">
        <aside className="w-16 theme-account-bg flex flex-col justify-between">
          <div>
            {accounts.map(account => (
              <div key={account.id} className={selectedClassName(account.id)}>
                <Badge className="mt-1" color="success" variant="dot" overlap="circular" invisible={!(unreads[account.id.toString()] > 0)}>
                  <Avatar
                    alt={account.domain}
                    src={account.avatar}
                    title={`${account.username}@${account.domain}`}
                    aria-label={`${account.username}@${account.domain}`}
                    className="m-1"
                    onClick={() => openAccount(account.id)}
                    onContextMenu={e => openContextMenu(account, e)}
                  />
                </Badge>
              </div>
            ))}
            <Menu open={accountMenu !== null} anchorEl={accountMenu?.anchor} onClose={() => setAccountMenu(null)}>
              <MenuItem onClick={() => deleteAccount(accountMenu.account)}>
                <ListItemIcon>
                  <FaTrash />
                </ListItemIcon>
                <FormattedMessage id="accounts.remove" />
              </MenuItem>
            </Menu>
            <div className="flex flex-col items-center">
              <IconButton
                size="large"
                onClick={() => setOpenNewModal(true)}
                title={formatMessage({ id: 'accounts.new.title' })}
                aria-label={formatMessage({ id: 'accounts.new.title' })}
              >
                <FaPlus className="text-gray-400 text-xl" />
              </IconButton>
            </div>
            <NewAccount opened={openNewModal} close={closeNewModal} />
          </div>
          <div className="settings text-gray-400 flex flex-col items-center mb-2">
            <IconButton
              size="large"
              title={formatMessage({ id: 'settings.title' })}
              aria-label={formatMessage({ id: 'settings.title' })}
              onClick={e => setSettingsAnchor(e.currentTarget)}
            >
              <FaGear className="text-gray-400 text-xl" />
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
          </div>
        </aside>
        {children}
        <Settings opened={openSettings} close={() => setOpenSettings(false)} reloadSettings={loadSettings} />
        <Thirdparty opened={openThirdparty} close={() => setOpenThirdparty(false)} />
      </main>
    </div>
  )
}
