import { RefObject, useEffect, useRef } from 'react'
import Picker from '@emoji-mart/react'
import { Popover, PopoverActions } from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import { data } from '@/utils/emojiData'

type Props = {
  anchorEl: HTMLElement | null
  onClose: () => void
  onEmojiSelect: (emoji: any) => void
}

export default function EmojiPicker(props: Props) {
  const popoverActions = useRef<PopoverActions>(null)

  return (
    <Popover open={props.anchorEl !== null} anchorEl={props.anchorEl} onClose={props.onClose} action={popoverActions}>
      <PickerContent popoverActions={popoverActions} onEmojiSelect={props.onEmojiSelect} />
    </Popover>
  )
}

type PickerContentProps = {
  popoverActions: RefObject<PopoverActions>
  onEmojiSelect: (emoji: any) => void
}

function PickerContent(props: PickerContentProps) {
  const { mode } = useColorScheme()
  const containerRef = useRef<HTMLDivElement>(null)

  // emoji-mart renders asynchronously, so the popover is first positioned with empty content
  useEffect(() => {
    const observer = new ResizeObserver(() => props.popoverActions.current?.updatePosition())
    observer.observe(containerRef.current)

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={containerRef}>
      <Picker data={data} onEmojiSelect={props.onEmojiSelect} previewPosition="none" set="native" perLine="7" theme={mode} />
    </div>
  )
}
