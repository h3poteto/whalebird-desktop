import { createTheme } from '@mui/material/styles'
import { blue, grey, teal } from '@mui/material/colors'

export const COLOR_MODE_STORAGE_KEY = 'color-mode'

const brandPalette = {
  primary: { main: blue[500] },
  secondary: { main: teal[500] }
}

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: brandPalette },
    dark: {
      palette: {
        ...brandPalette,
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
    }
  }
})
