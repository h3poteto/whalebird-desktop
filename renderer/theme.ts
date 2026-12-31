import { createTheme } from '@mui/material/styles'
import { blue, common, grey, teal } from '@mui/material/colors'

type ContentPalette = {
  primary: string
  emphasis: string
  secondary: string
  tertiary: string
  border: string
  outline: string
  hover: string
  menu: string
}

declare module '@mui/material/styles' {
  interface Palette {
    content: ContentPalette
  }
  interface PaletteOptions {
    content?: ContentPalette
  }
}

export const COLOR_MODE_STORAGE_KEY = 'color-mode'

const brandPalette = {
  primary: { main: blue[500] },
  secondary: { main: teal[500] }
}

const lightContent: ContentPalette = {
  primary: common.black,
  emphasis: grey[800],
  secondary: grey[600],
  tertiary: grey[500],
  border: grey[200],
  outline: grey[200],
  hover: grey[100],
  menu: common.white
}

const darkContent: ContentPalette = {
  primary: grey[300],
  emphasis: grey[200],
  secondary: grey[500],
  tertiary: grey[400],
  border: grey[800],
  outline: grey[700],
  hover: grey[800],
  menu: grey[800]
}

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: { ...brandPalette, content: lightContent } },
    dark: {
      palette: {
        ...brandPalette,
        content: darkContent,
        background: { default: grey[900], paper: grey[900] }
      }
    }
  },
  typography: {
    // Inherit so that the font chosen in the settings is applied
    fontFamily: 'inherit'
  },
  components: {
    MuiTextField: {
      defaultProps: { size: 'small', fullWidth: true }
    },
    MuiTabs: {
      styleOverrides: {
        root: ({ theme }) => ({ backgroundColor: theme.vars.palette.content.hover })
      }
    }
  }
})
