import { Box, Combobox, Flex, Portal, Text, createListCollection } from "@chakra-ui/react";
import { useMemo, useState } from "react";
import { LuSearch } from "react-icons/lu";
import { usePortalled } from "~/shared/ui/portal-context";
import { useFilterItemSearch } from "../queries";
import type { ListItem, SearchKind } from "../types";

interface ItemSearchProps {
  placeholder: string;
  /** Search TMDB, or filter a list the page already has */
  source: { kind: SearchKind } | { items: ListItem[] };
  /** Ids already picked, left out of the results */
  exclude: string[];
  onAdd: (item: ListItem) => void;
  imageStyle?: "person" | "logo";
}

/** Find a value that isn't among the suggested pills; picking it adds a pill */
export default function ItemSearch({ placeholder, source, exclude, onAdd, imageStyle }: ItemSearchProps) {
  const portalled = usePortalled();
  const [input, setInput] = useState("");
  const kind = "kind" in source ? source.kind : null;
  // Hooks can't be conditional: a local list passes an empty query, which never fetches
  const remote = useFilterItemSearch(kind ?? "keyword", kind ? input : "");

  const query = input.trim().toLowerCase();
  const results = useMemo(() => {
    const found = kind
      ? remote.data ?? []
      : query
        ? (source as { items: ListItem[] }).items.filter((item) => item.name.toLowerCase().includes(query)).slice(0, 8)
        : [];
    return found.filter((item) => !exclude.includes(item.id));
  }, [kind, remote.data, query, source, exclude]);

  const collection = useMemo(
    () => createListCollection({ items: results, itemToString: (item) => item.name, itemToValue: (item) => item.id }),
    [results]
  );
  const searching = Boolean(kind) && query.length >= 2 && remote.isFetching;

  return (
    <Combobox.Root
      collection={collection}
      inputValue={input}
      onInputValueChange={(e) => setInput(e.inputValue)}
      value={[]}
      onValueChange={(e) => {
        const item = results.find((result) => result.id === e.value[0]);
        if (item) onAdd(item);
        setInput("");
      }}
      selectionBehavior="clear"
      inputBehavior="autohighlight"
      size="sm"
      width="100%"
    >
      <Combobox.Control>
        <Box position="absolute" left={2.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
          <LuSearch size={14} />
        </Box>
        <Combobox.Input placeholder={placeholder} ps={8} />
      </Combobox.Control>
      <Portal disabled={!portalled}>
        <Combobox.Positioner>
          <Combobox.Content>
            {query.length > 0 && results.length === 0 && (
              <Text px={3} py={2} fontSize="sm" color="fg.muted">
                {searching ? "Searching…" : kind && query.length < 2 ? "Keep typing…" : "No matches"}
              </Text>
            )}
            {results.map((item) => (
              <Combobox.Item item={item} key={item.id}>
                <Flex align="center" gap={2} minW={0}>
                  {imageStyle && (
                    <Box boxSize="24px" rounded={imageStyle === "person" ? "full" : "sm"} overflow="hidden" bg="bg.emphasized" flexShrink={0}>
                      {item.image && <Box asChild boxSize="100%" objectFit="cover"><img src={`https://image.tmdb.org/t/p/w92${item.image}`} alt="" loading="lazy" /></Box>}
                    </Box>
                  )}
                  <Text truncate>{item.name}</Text>
                  {item.detail && <Text fontSize="xs" color="fg.muted" flexShrink={0}>{item.detail}</Text>}
                </Flex>
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  );
}
