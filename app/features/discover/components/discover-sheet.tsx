import { Box, CloseButton, Dialog, Drawer, Flex, Portal, useBreakpointValue, type BoxProps } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { InsideModal } from "~/shared/ui/portal-context";

interface DiscoverSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Shown beside the title, e.g. the premium badge */
  badge?: ReactNode;
  /** A SheetBody, optionally followed by a SheetFooter */
  children: ReactNode;
}

/**
 * A dialog on desktop and a bottom sheet on phones. Contents mount when it
 * opens and unmount when it closes, so they start fresh each time.
 * It only opens after a click, so the breakpoint hook is safe here.
 */
export default function DiscoverSheet({ open, onClose, title, badge, children }: DiscoverSheetProps) {
  const isDesktop = useBreakpointValue({ base: false, md: true });
  const onOpenChange = (e: { open: boolean }) => {
    if (!e.open) onClose();
  };

  if (isDesktop) {
    return (
      <Dialog.Root open={open} onOpenChange={onOpenChange} size="lg" motionPreset="slide-in-bottom" lazyMount unmountOnExit>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content maxH="85vh" overflow="hidden" display="flex" flexDirection="column">
              <Dialog.Header>
                <Flex align="center" gap={3}>
                  <Dialog.Title>{title}</Dialog.Title>
                  {badge}
                </Flex>
              </Dialog.Header>
              <InsideModal>{children}</InsideModal>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} placement="bottom" lazyMount unmountOnExit>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content roundedTop="xl" maxH="90dvh" overflow="hidden" display="flex" flexDirection="column">
            <Drawer.Header>
              <Flex align="center" gap={3}>
                <Drawer.Title>{title}</Drawer.Title>
                {badge}
              </Flex>
            </Drawer.Header>
            <InsideModal>{children}</InsideModal>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

/** The scrolling part of a DiscoverSheet */
export function SheetBody(props: BoxProps) {
  return <Box flex="1" minH={0} overflowY="auto" px={6} pt={1} pb={6} {...props} />;
}

/** Actions pinned to the bottom of a DiscoverSheet */
export function SheetFooter(props: BoxProps) {
  return (
    <Box
      flexShrink={0}
      borderTop="1px solid"
      borderColor="border"
      px={6}
      pt={4}
      pb={{ base: "calc(16px + env(safe-area-inset-bottom))", md: 4 }}
      {...props}
    />
  );
}
