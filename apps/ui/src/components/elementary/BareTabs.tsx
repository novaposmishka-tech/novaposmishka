"use client"

/**
 * Radix's tabs, unstyled, for a server component to lay out as its design
 * draws them: the keyboard handling, the roles and the panel switching are
 * Radix's, every look is the caller's. A panel shown anew mounts again, so a
 * `cascade` list inside it plays each time its tab is picked.
 */
export {
  Content as TabPanel,
  List as TabList,
  Root as TabRoot,
  Trigger as TabTrigger,
} from "@radix-ui/react-tabs"
