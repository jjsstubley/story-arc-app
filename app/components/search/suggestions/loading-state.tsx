import { Box, Flex, Skeleton, SkeletonText, Stack } from "@chakra-ui/react";

/** Placeholder cards shaped like suggestions while the first one streams in */
const LoadingState = () => {
  return (
    <Stack gap={4} aria-busy="true" aria-label="Finding recommendations">
      {[0, 1].map((i) => (
        <Flex key={i} p={4} gap={{ base: 4, md: 8 }} rounded="md" bg="gray.900" direction={{ base: "column", sm: "row" }}>
          <Skeleton width={{ base: "160px", sm: "200px", md: "250px" }} aspectRatio={2 / 3} rounded="md" flexShrink={0} />
          <Box flex="1" minW={0}>
            <Skeleton height="36px" width="60%" mb={4} />
            <Skeleton height="72px" mb={4} rounded="md" />
            <SkeletonText noOfLines={4} />
          </Box>
        </Flex>
      ))}
    </Stack>
  );
};

export default LoadingState;
