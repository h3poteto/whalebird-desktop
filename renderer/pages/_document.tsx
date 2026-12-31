import Document, { DocumentContext, DocumentProps, Html, Head, Main, NextScript } from 'next/document'
import { DocumentHeadTags, DocumentHeadTagsProps, documentGetInitialProps } from '@mui/material-nextjs/v15-pagesRouter'
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript'
import { COLOR_MODE_STORAGE_KEY } from '@/theme'

export default class MyDocument extends Document<DocumentProps & DocumentHeadTagsProps> {
  static async getInitialProps(ctx: DocumentContext) {
    return documentGetInitialProps(ctx)
  }

  render() {
    return (
      <Html>
        <Head>
          <DocumentHeadTags {...this.props} />
        </Head>
        <body>
          <InitColorSchemeScript attribute="class" defaultMode="light" modeStorageKey={COLOR_MODE_STORAGE_KEY} />
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}
