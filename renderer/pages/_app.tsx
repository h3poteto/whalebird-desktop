import type { AppProps } from 'next/app'
import '../app.css'
import AccountLayout from '@/components/layouts/account'
import TimelineLayout from '@/components/layouts/timelines'
import { IntlProviderWrapper } from '@/provider/i18n'
import { AppCacheProvider } from '@mui/material-nextjs/v15-pagesRouter'
import { ThemeProvider } from '@mui/material/styles'
import { ToastProvider } from '@/provider/toast'
import { UnreadsProvider } from '@/provider/unreads'
import { AccountsProvider } from '@/provider/accounts'
import { ListsProvider } from '@/provider/lists'
import { COLOR_MODE_STORAGE_KEY, theme } from '@/theme'

export default function MyApp(props: AppProps) {
  const { Component, pageProps } = props

  return (
    <AppCacheProvider {...props}>
      <ThemeProvider theme={theme} defaultMode="light" modeStorageKey={COLOR_MODE_STORAGE_KEY}>
        <IntlProviderWrapper>
          <ToastProvider>
            <UnreadsProvider>
              <AccountsProvider>
                <ListsProvider>
                  <AccountLayout>
                    <TimelineLayout>
                      <Component {...pageProps} />
                    </TimelineLayout>
                  </AccountLayout>
                </ListsProvider>
              </AccountsProvider>
            </UnreadsProvider>
          </ToastProvider>
        </IntlProviderWrapper>
      </ThemeProvider>
    </AppCacheProvider>
  )
}
