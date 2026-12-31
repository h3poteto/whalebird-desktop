import { Box } from '@mui/material'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import { db } from '@/db'
import { FormattedMessage } from 'react-intl'

export default function Index() {
  const router = useRouter()

  useEffect(() => {
    const f = async () => {
      const accounts = await db.accounts.toArray()
      if (accounts.length > 0) {
        if (typeof localStorage !== 'undefined') {
          const lastAccount = localStorage.getItem(`lastAccount`)
          if (parseInt(lastAccount) >= 0) {
            router.push(`/accounts/${lastAccount}`)
          } else {
            router.push(`/accounts/${accounts[0].id}`)
          }
        } else {
          router.push(`/accounts/${accounts[0].id}`)
        }
      }
    }
    f()
  }, [])

  return (
    <Box sx={{ height: '100vh', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <Box sx={{ textAlign: 'center', color: 'content.tertiary' }}>
        <Box component="p" sx={{ mb: 2 }}>
          <FormattedMessage id="main.no_accounts_title" />
        </Box>
        <Box component="p" sx={{ fontSize: '0.875rem', lineHeight: '1.25rem' }}>
          <FormattedMessage id="main.no_accounts_description" />
        </Box>
      </Box>
    </Box>
  )
}
