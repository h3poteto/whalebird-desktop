import { InputAdornment, Tab, Tabs, TextField } from '@mui/material'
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
      <div className="flex timeline-wrapper">
        <section className={`h-full ${timelineClass()}`}>
          <div className="w-full theme-text-primary p-2 flex justify-center" style={{ height: '56px' }}>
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
          </div>
          <Tabs value={activeTab} onChange={(_, tab) => setActiveTab(tab)} variant="fullWidth">
            <Tab value="statuses" label={<FormattedMessage id="search.statuses" />} />
            <Tab value="accounts" label={<FormattedMessage id="search.accounts" />} />
            <Tab value="hashtags" label={<FormattedMessage id="search.hashtags" />} />
          </Tabs>
          <div className="overflow-y-auto" style={{ height: 'calc(100% - 56px - 48px)' }}>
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
              <div className="p-4">
                <Accounts users={results.accounts} loading={loading} />
              </div>
            )}
            {activeTab === 'hashtags' && (
              <div className="p-4">
                <Hashtags hashtags={results.hashtags} loading={loading} />
              </div>
            )}
          </div>
        </section>
        <Detail client={props.client} account={props.account} className="detail" openMedia={props.openMedia} />
      </div>
    </>
  )
}
