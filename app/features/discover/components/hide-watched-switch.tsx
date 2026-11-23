import { Switch } from "@chakra-ui/react";

/** "Hide films I've watched", for signed-in users; sits beside "Only my services" */
export default function HideWatchedSwitch({ checked, onChange }: { checked: boolean; onChange: (hide: boolean) => void }) {
  return (
    <Switch.Root size="sm" colorPalette="orange" checked={checked} onCheckedChange={(e) => onChange(e.checked)}>
      <Switch.HiddenInput />
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Switch.Label fontSize="sm">Hide films I&apos;ve watched</Switch.Label>
    </Switch.Root>
  );
}
