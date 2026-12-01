import type { ReactNode } from "react"
import { UI } from "../lib/ui"

/** Background "well" around an input so its text doesn't sit flush against the edge. */
export function Well({ focused, children }: { focused: boolean; children: ReactNode }) {
  return (
    <box
      flexGrow={1}
      flexDirection="row"
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={focused ? UI.inputBgFocused : UI.inputBg}
    >
      {children}
    </box>
  )
}
