import { Alert, Box } from '@mui/material'
import React, { useState, createContext, useContext } from 'react'

type ToastTypes = 'info' | 'success' | 'failure' | 'warning'

const ToastContext = createContext(({}: { text: string; type?: ToastTypes }) => {})
ToastContext.displayName = 'ToastContext'

export const useToast = () => {
  return useContext(ToastContext)
}

type Props = {
  children: React.ReactNode
}

export const ToastProvider: React.FC<Props> = ({ children }) => {
  const [showable, setShowable] = useState(false)
  const [toastText, setToastText] = useState('')
  const [toastType, setToastType] = useState<ToastTypes>('info')

  const showToast = ({ text, type = 'info' }: { text: string; type?: ToastTypes }) => {
    setToastText(text)
    setToastType(type)
    setShowable(true)
    setTimeout(() => {
      setShowable(false)
    }, 10000)
  }

  const severity = toastType === 'failure' ? 'error' : toastType

  return (
    <ToastContext.Provider value={showToast}>
      <Box sx={{ display: showable ? 'block' : 'none', position: 'fixed', top: 8, left: '50%', transform: 'translateX(-50%)' }}>
        <Alert severity={severity} variant="filled">
          <span>{toastText}</span>
        </Alert>
      </Box>
      {children}
    </ToastContext.Provider>
  )
}
