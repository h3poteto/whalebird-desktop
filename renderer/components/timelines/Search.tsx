import { Box, InputAdornment, Tab, Tabs, TextField } from '@mui/material'
import { Entity, MegalodonInterface } from 'megalodon'
import { useRouter } from 'next/router'
import { FormEvent, useEffect, useState } from 'react'
import { FaMagnifyingGlass } from 'react-icons/fa6'
import { FormattedMessage, useIntl } from 'react-intl'
import Statuses from './search/Statuses'
import { Account } from '@/db'
import Accounts from './search/Accounts'
import Hashtags from './search/Hashtags'
import Detail from '../detail/Detail'

type Props = {
  client: MegalodonInterface
  account: Account
  openMedia: (media: Array<Entity.Attachment>, index: number) => void
}

export default function Search(props: Props) {
  const router = useRouter()
  const { formatMessage } = useIntl()

  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('statuses')
  const [results, setResults] = useState<Entity.Results>({
    accounts: [],
    hashtags: [],
    statuses: []
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (router.query.q) {
      setQuery(router.query.q as string)
      search(router.query.q as string)
    }
  }, [router.query.q])

  const search = (query: string) => {
    setLoading(true)
    setResults({
      accounts: [],
      hashtags: [],
      statuses: []
    })
    props.client
      .search(query)
      .then(res => {
        setResults(res.data)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const word = ((ev.target as HTMLFormElement).elements[0] as HTMLInputElement).value
    if (word.length > 0) {
      router.push({
        query: Object.assign({}, router.query, {
          timeline: 'search',
          q: word
        })
      })
    }
  }

  const timelineClass = () => {
    if (router.query.detail) {
      return 'timeline-with-drawer'
    }
    return 'timeline'
  }

  return (
    <>
      <Box className="timeline-wrapper" sx={{ display: 'flex' }}>
        <Box component="section" className={timelineClass()} sx={{ height: '100%' }}>
          <Box className="theme-text-primary" sx={{ width: '100%', p: 1, display: 'flex', justifyContent: 'center', height: 56 }}>
            <form onSubmit={ev => submit(ev)}>
              <TextField
                placeholder={formatMessage({ id: 'timeline.search' })}
                value={query}
                onChange={e => setQuery(e.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <FaMagnifyingGlass />
                      </InputAdornment>
                    )
                  }
                }}
              />
            </form>
          </Box>
          <Tabs value={activeTab} onChange={(_, tab) => setActiveTab(tab)} variant="fullWidth">
            <Tab value="statuses" label={<FormattedMessage id="search.statuses" />} />
            <Tab value="accounts" label={<FormattedMessage id="search.accounts" />} />
            <Tab value="hashtags" label={<FormattedMessage id="search.hashtags" />} />
          </Tabs>
          <Box sx={{ overflowY: 'auto', height: 'calc(100% - 56px - 48px)' }}>
            {activeTab === 'statuses' && (
              <Statuses
                statuses={results.statuses}
                client={props.client}
                account={props.account}
                openMedia={props.openMedia}
                loading={loading}
              />
            )}
            {activeTab === 'accounts' && (
              <Box sx={{ p: 2 }}>
                <Accounts users={results.accounts} loading={loading} />
              </Box>
            )}
            {activeTab === 'hashtags' && (
              <Box sx={{ p: 2 }}>
                <Hashtags hashtags={results.hashtags} loading={loading} />
              </Box>
            )}
          </Box>
        </Box>
        <Detail client={props.client} account={props.account} className="detail" openMedia={props.openMedia} />
      </Box>
    </>
  )
}
