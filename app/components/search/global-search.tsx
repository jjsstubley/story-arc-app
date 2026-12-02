import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "@remix-run/react";
import { Input, Box, Spinner } from "@chakra-ui/react";

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const timeoutRef = useRef<NodeJS.Timeout>();
  // The query we last navigated to. When the URL catches up to it, the user may
  // already have typed more, so we must not overwrite the input.
  const lastSentRef = useRef<string | null>(null);

  const currentQuery = searchParams.get("q") || "";

  // Debounced search function
  const debouncedSearch = useCallback((searchQuery: string) => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      const trimmed = searchQuery.trim();
      if (trimmed) {
        setIsSearching(true);
        lastSentRef.current = trimmed;
        navigate(`/search/overview?q=${encodeURIComponent(trimmed)}`);
      } else if (searchQuery === "" && currentQuery) {
        lastSentRef.current = "";
        navigate("/");
      }
    }, 300);
  }, [navigate, currentQuery]);

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    debouncedSearch(newQuery);
  };

  // Sync input with URL changes that didn't come from typing here
  // (back/forward, links). Skip the URL catching up to our own search.
  useEffect(() => {
    if (currentQuery === lastSentRef.current) return;
    lastSentRef.current = null;
    setQuery(currentQuery);
  }, [currentQuery]);

  // Reset searching state
  useEffect(() => {
    setIsSearching(false);
  }, [currentQuery]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <Box position="relative"  flex={1}>
      <Input
        value={query}
        onChange={handleInputChange}
        placeholder="Search movies, shows, people..."
        size="md"
        pr={isSearching ? 10 : 4}
      />
      {isSearching && (
        <Box
          position="absolute"
          right={3}
          top="50%"
          transform="translateY(-50%)"
        >
          <Spinner size="sm" />
        </Box>
      )}
    </Box>
  );
}