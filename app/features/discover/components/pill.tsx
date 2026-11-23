import { Box, Button } from "@chakra-ui/react";
import type { ListItem } from "../types";

interface PillProps {
  item: ListItem;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
  palette?: string;
  /** "person" shows a round photo, "logo" a square logo */
  imageStyle?: "person" | "logo";
}

/** A toggleable filter value */
export default function Pill({ item, selected, onToggle, disabled, palette = "orange", imageStyle }: PillProps) {
  return (
    <Button
      size="xs"
      rounded="full"
      variant={selected ? "solid" : "outline"}
      colorPalette={selected ? palette : "gray"}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      ps={imageStyle && item.image ? 1 : undefined}
    >
      {imageStyle && item.image && (
        <Box asChild boxSize="18px" rounded={imageStyle === "person" ? "full" : "sm"} objectFit="cover" flexShrink={0}>
          <img src={`https://image.tmdb.org/t/p/w92${item.image}`} alt="" loading="lazy" />
        </Box>
      )}
      {item.name}
    </Button>
  );
}
