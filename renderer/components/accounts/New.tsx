import generator, { MegalodonInterface, OAuth, detector } from 'megalodon'
import { FormEvent, useState } from 'react'
import { db } from '@/db'
import { FormattedMessage, useIntl } from 'react-intl'
import { Alert, Box, Button, CircularProgress, Dialog, DialogContent, DialogTitle, IconButton, TextField, Typography } from '@mui/material'
import { invoke } from '@/utils/invoke'
import { FaClipboard } from 'react-icons/fa6'

type NewProps = {
  opened: boolean
  close: () => void
}

export default function New(props: NewProps) {
  const [sns, setSNS] = useState<'mastodon' | 'pleroma' | 'firefish' | 'friendica' | null>(null)
  const [domain, setDomain] = useState<string>('')
  const [client, setClient] = useState<MegalodonInterface>()
  const [appData, setAppData] = useState<OAuth.AppData>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { formatMessage } = useIntl()

  const close = () => {
    setSNS(null)
    setDomain('')
    setClient(undefined)
    setAppData(undefined)
    setError('')
    setLoading(false)
    props.close()
  }

  const checkDomain = async () => {
    setError('')
    setLoading(true)
    const input = document.getElementById('domain') as HTMLInputElement
    setDomain(input.value)
    const url = `https://${input.value}`
    const sns = await detector(url).catch(() => {
      setError(formatMessage({ id: 'accounts.new.detector_error' }, { domain: input.value }))
      return undefined
    })
    if (!sns) {
      setLoading(false)
      return
    }
    setSNS(sns)
    const client = generator(sns, url)
    setClient(client)
    const appData = await client.registerApp('Whalebird', {}).catch(() => {
      setError(formatMessage({ id: 'accounts.new.register_error' }))
      return undefined
    })
    setLoading(false)
    if (!appData) {
      return
    }
    setAppData(appData)
    invoke('open-browser', appData.url)
  }

  const handleDomainSubmit = (e: FormEvent) => {
    e.preventDefault()
    checkDomain()
  }

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const authorize = async () => {
    setError('')
    setLoading(true)
    if (!client || !appData) return
    const input = document.getElementById('authorization') as HTMLInputElement
    let authorizationCode = null
    if (appData.session_token) {
      authorizationCode = appData.session_token
    } else {
      authorizationCode = input.value
    }
    const tokenData = await client.fetchAccessToken(appData.client_id, appData.client_secret, authorizationCode).catch(() => {
      setError(formatMessage({ id: 'accounts.new.token_error' }))
      return undefined
    })
    if (!tokenData) {
      setLoading(false)
      return
    }
    if (!sns) {
      setLoading(false)
      return
    }
    const cli = generator(sns, `https://${domain}`, tokenData.access_token, 'Whalebird')
    const acct = await cli.verifyAccountCredentials().catch(() => {
      setError(formatMessage({ id: 'accounts.new.credential_error' }))
      return undefined
    })
    setLoading(false)
    if (!acct) {
      return
    }
    await db.accounts.add({
      username: acct.data.username,
      account_id: acct.data.id,
      avatar: acct.data.avatar,
      client_id: appData.client_id,
      client_secret: appData.client_secret,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      url: `https://${domain}`,
      domain: domain,
      sns: sns
    })
    close()
  }

  const handleAuthorizeSubmit = (e: FormEvent) => {
    e.preventDefault()
    authorize()
  }

  return (
    <>
      <Dialog open={props.opened} onClose={close} maxWidth="xs" fullWidth>
        <DialogTitle>
          <FormattedMessage id="accounts.new.title" />
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" variant="filled" sx={{ mb: 1 }}>
              <span>{error}</span>
            </Alert>
          )}
          <div>
            {sns === null ? (
              <Box component="form" sx={{ display: 'flex', maxWidth: 448, flexDirection: 'column', gap: 1 }} onSubmit={handleDomainSubmit}>
                <div>
                  <Typography>
                    <FormattedMessage id="accounts.new.domain" />
                  </Typography>
                </div>
                <TextField id="domain" placeholder="mastodon.social" autoFocus />
                <Button type="submit" variant="contained" loading={loading}>
                  <FormattedMessage id="accounts.new.sign_in" />
                </Button>
              </Box>
            ) : (
              <>
                {appData ? (
                  <Box
                    component="form"
                    sx={{ display: 'flex', maxWidth: 448, flexDirection: 'column', gap: 1 }}
                    onSubmit={handleAuthorizeSubmit}
                  >
                    <div>
                      <Typography>
                        <FormattedMessage id="accounts.new.authorization_url" />
                      </Typography>
                    </div>
                    <Box sx={{ width: '100%', px: 0.5, display: 'flex', justifyContent: 'space-between' }}>
                      <Box
                        component="span"
                        className="no-scroll"
                        sx={[
                          { whiteSpace: 'nowrap', overflowX: 'auto', width: '91.666667%', p: 0.5, bgcolor: 'grey.200' },
                          theme => theme.applyStyles('dark', { bgcolor: 'grey.800' })
                        ]}
                      >
                        {appData.url}
                      </Box>
                      <IconButton
                        size="small"
                        color="primary"
                        title={formatMessage({ id: 'accounts.new.copy_authorization_url' })}
                        onClick={() => copyText(appData.url)}
                      >
                        <FaClipboard size="1.25rem" />
                      </IconButton>
                    </Box>
                    {appData.session_token ? (
                      <>
                        <Box sx={{ color: 'grey.600' }}>
                          <FormattedMessage id="accounts.new.without_code_authorize" />
                        </Box>
                      </>
                    ) : (
                      <>
                        <div>
                          <Typography>
                            <FormattedMessage id="accounts.new.authorization_code" />
                          </Typography>
                          <Typography variant="body2">
                            <FormattedMessage id="accounts.new.authorization_helper" />
                          </Typography>
                        </div>
                        <TextField id="authorization" autoFocus />
                      </>
                    )}

                    <Button type="submit" variant="contained" disabled={loading}>
                      <FormattedMessage id="accounts.new.authorize" />
                    </Button>
                  </Box>
                ) : (
                  <Box sx={{ textAlign: 'center', pt: 1 }}>
                    <CircularProgress size={24} sx={{ display: 'block', m: 'auto' }} />
                  </Box>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
