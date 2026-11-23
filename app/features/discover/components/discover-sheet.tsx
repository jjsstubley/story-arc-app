import { CloseButton, Dialog, Drawer, Flex, Portal, useBreakpointValue } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { InsideModal } from "~/shared/ui/portal-context";

interface DiscoverSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Shown beside the title, e.g. the premium badge */
  badge?: ReactNode;
  children: ReactNode;
}

/** A dialog on desktop and a bottom sheet on phones. Only opens after a click, so the breakpoint hook is safe. */
export default function DiscoverSheet({ open, onClose, title, badge, children }: DiscoverSheetProps) {
  const isDesktop = useBreakpointValue({ base: false, md: true });
  const onOpenChange = (e: { open: boolean }) => {
    if (!e.open) onClose();
  };

  if (isDesktop) {
    return (
      <Dialog.Root open={open} onOpenChange={onOpenChange} size="lg" motionPreset="slide-in-bottom" scrollBehavior="inside" lazyMount unmountOnExit>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content maxH="85vh">
              <Dialog.Header>
                <Flex align="center" gap={3}>
                  <Dialog.Title>{title}</Dialog.Title>
                  {badge}
                </Flex>
              </Dialog.Header>
              <Dialog.Body pb={6}>
                <InsideModal>{children}</InsideModal>
              </Dialog.Body>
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
          <Drawer.Content roundedTop="xl" maxH="90dvh">
            <Drawer.Header>
              <Flex align="center" gap={3}>
                <Drawer.Title>{title}</Drawer.Title>
                {badge}
              </Flex>
            </Drawer.Header>
            <Drawer.Body pb="calc(16px + env(safe-area-inset-bottom))">
              <InsideModal>{children}</InsideModal>
            </Drawer.Body>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}
