import { localeType } from '@/provider/i18n'
import { invoke } from '@/utils/invoke'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography
} from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import { ChangeEvent, useEffect, useState } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'

type Props = {
  opened: boolean
  close: () => void
  reloadSettings: () => void
}

const languages = [
  {
    label: 'Čeština',
    value: 'cs'
  },
  {
    label: 'Deutsch',
    value: 'de'
  },
  {
    label: 'English',
    value: 'en'
  },
  {
    label: 'español',
    value: 'es-ES'
  },
  {
    label: 'français',
    value: 'fr'
  },
  {
    label: 'Gàidhlig',
    value: 'gd'
  },
  {
    label: 'magyar nyelv',
    value: 'hu'
  },
  {
    label: 'Bahasa Indonesia',
    value: 'id'
  },
  {
    label: 'Italiano',
    value: 'it'
  },
  {
    label: '日本語',
    value: 'ja'
  },
  {
    label: '한국어',
    value: 'ko'
  },
  {
    label: 'norsk',
    value: 'no'
  },
  {
    label: 'Português',
    value: 'pt-PT'
  },
  {
    label: '简体字',
    value: 'zh-CN'
  },
  {
    label: '繁体字',
    value: 'zh-TW'
  }
]

const themes = [
  {
    label: 'Blue',
    value: 'theme-blue'
  },
  {
    label: 'Orange',
    value: 'theme-orange'
  },
  {
    label: 'Purple',
    value: 'theme-purple'
  },
  {
    label: 'Green',
    value: 'theme-green'
  },
  {
    label: 'Brown',
    value: 'theme-brown'
  },
  {
    label: 'Gray',
    value: 'theme-gray'
  }
]

type ProxyValue = 'no' | 'os' | 'manual'

export default function Settings(props: Props) {
  const [language, setLanguage] = useState<localeType>('en')
  const [fontSize, setFontSize] = useState<number>(16)
  const [theme, setTheme] = useState<string>('theme-blue')
  const { mode, setMode } = useColorScheme()
  const [proxy, setProxy] = useState<ProxyValue>('no')
  const [proxyProtocol, setProxyProtocol] = useState<string | null>(null)
  const [proxyHost, setProxyHost] = useState<string | null>(null)
  const [proxyPort, setProxyPort] = useState<string | null>(null)
  const [fontFamilies, setFontFamilies] = useState<Array<string>>([])
  const [fontFamily, setFontFamily] = useState<string | null>(null)
  const { formatMessage } = useIntl()

  useEffect(() => {
    const f = async () => {
      const lists = await invoke('list-fonts', null)
      if (lists) {
        setFontFamilies(lists)
      }
    }
    f()
    if (typeof localStorage !== 'undefined') {
      const lang = localStorage.getItem('language')
      if (lang) {
        setLanguage(lang as localeType)
      } else {
        setLanguage('en')
      }
      const fontSize = localStorage.getItem('fontSize')
      if (fontSize) {
        setFontSize(parseInt(fontSize))
      }
      const fontFamily = localStorage.getItem('fontFamily')
      if (fontFamily) {
        setFontFamily(fontFamily)
      }
      const theme = localStorage.getItem('theme')
      if (theme) {
        setTheme(theme)
      }
      const proxyMode = localStorage.getItem('proxyMode')
      if (proxyMode) {
        setProxy(proxyMode as ProxyValue)
      }
      const proxyProtocol = localStorage.getItem('proxyProtocol')
      if (proxyProtocol) {
        setProxyProtocol(proxyProtocol)
      }
      const proxyHost = localStorage.getItem('proxyHost')
      if (proxyHost) {
        setProxyHost(proxyHost)
      }
      const proxyPort = localStorage.getItem('proxyPort')
      if (proxyPort) {
        setProxyPort(proxyPort)
      }
    }
  }, [])

  const languageChanged = (e: string) => {
    setLanguage(e as localeType)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('language', e)
    }
    props.reloadSettings()
  }

  const fontSizeChanged = (e: ChangeEvent<HTMLInputElement>) => {
    setFontSize(parseInt(e.target.value))
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('fontSize', e.target.value)
    }
    props.reloadSettings()
  }

  const fontFamilyChanged = (e: string) => {
    setFontFamily(e)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('fontFamily', e)
    }
    props.reloadSettings()
  }

  const themeChanged = (e: string) => {
    setTheme(e)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('theme', e)
    }
    props.reloadSettings()
  }

  const save = () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('proxyMode', proxy)
      localStorage.setItem('proxyProtocol', proxyProtocol)
      localStorage.setItem('proxyHost', proxyHost)
      localStorage.setItem('proxyPort', proxyPort)
    }
    props.reloadSettings()
    props.close()
  }

  return (
    <Dialog open={props.opened} onClose={props.close} maxWidth="sm" fullWidth>
      <DialogTitle>
        <FormattedMessage id="settings.title" />
      </DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.font_size" />
              </Typography>
            </div>
            <div>
              <TextField type="number" value={fontSize} onChange={fontSizeChanged} />
            </div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.font_family" />
              </Typography>
            </div>
            <div>
              <TextField
                select
                onChange={e => fontFamilyChanged(e.target.value)}
                value={fontFamilies.includes(fontFamily) ? fontFamily : ''}
              >
                {fontFamilies.map((font, index) => (
                  <MenuItem key={index} value={font}>
                    {font}
                  </MenuItem>
                ))}
              </TextField>
            </div>
          </div>
          <div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.language" />
              </Typography>
            </div>
            <div>
              <TextField select id="language" onChange={e => languageChanged(e.target.value)} value={language}>
                {languages.map(lang => (
                  <MenuItem key={lang.value} value={lang.value}>
                    {lang.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
          </div>
          <div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.mode" />
              </Typography>
            </div>
            <div>
              <RadioGroup row name="mode" value={mode ?? 'light'} onChange={(_, value) => setMode(value as 'dark' | 'light')}>
                <FormControlLabel value="dark" control={<Radio />} label={<FormattedMessage id="settings.dark_mode" />} />
                <FormControlLabel value="light" control={<Radio />} label={<FormattedMessage id="settings.light_mode" />} />
              </RadioGroup>
            </div>
          </div>
          <div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.theme" />
              </Typography>
            </div>
            <div>
              <TextField select id="theme" onChange={e => themeChanged(e.target.value)} value={theme}>
                {themes.map(t => (
                  <MenuItem key={t.value} value={t.value}>
                    {t.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
          </div>
          <div>
            <div className="mb-2">
              <Typography>
                <FormattedMessage id="settings.proxy.title" />
              </Typography>
            </div>
            <div className="flex flex-col gap-2">
              <RadioGroup name="proxy" value={proxy} onChange={(_, value) => setProxy(value as ProxyValue)}>
                <FormControlLabel value="no" control={<Radio />} label={<FormattedMessage id="settings.proxy.no" />} />
                <FormControlLabel value="os" control={<Radio />} label={<FormattedMessage id="settings.proxy.os" />} />
                <FormControlLabel value="manual" control={<Radio />} label={<FormattedMessage id="settings.proxy.manual" />} />
              </RadioGroup>
              <div className="flex gap-2">
                <TextField
                  select
                  className="w-1/4"
                  disabled={proxy !== 'manual'}
                  label={formatMessage({ id: 'settings.proxy.protocol' })}
                  value={proxyProtocol ?? ''}
                  onChange={e => setProxyProtocol(e.target.value)}
                >
                  <MenuItem value="http">
                    <FormattedMessage id="settings.proxy.http" />
                  </MenuItem>
                  <MenuItem value="socks">
                    <FormattedMessage id="settings.proxy.socks" />
                  </MenuItem>
                </TextField>
                <TextField
                  className="w-1/2"
                  disabled={proxy !== 'manual'}
                  label={formatMessage({ id: 'settings.proxy.host' })}
                  value={proxyHost ?? ''}
                  onChange={e => setProxyHost(e.target.value)}
                />
                <TextField
                  className="w-1/4"
                  disabled={proxy !== 'manual'}
                  label={formatMessage({ id: 'settings.proxy.port' })}
                  value={proxyPort ?? ''}
                  onChange={e => setProxyPort(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
      <DialogActions>
        <Button color="error" onClick={props.close}>
          <FormattedMessage id="settings.cancel" />
        </Button>
        <Button variant="contained" onClick={save}>
          <FormattedMessage id="settings.save" />
        </Button>
      </DialogActions>
    </Dialog>
  )
}
