import { Box, Image } from "@chakra-ui/react";
import '~/styles.css'
import { tmdbImage, tmdbImageUrl } from "~/shared/tmdb-image";

/** The credit page's portrait: one column of a 3-column grid from `lg`, full width below. */
export const CREDIT_IMAGE_SIZES = "(min-width: 64em) 30vw, 100vw";

const CreditImage = ({backdrop_path} : {backdrop_path: string, size?: string}) => {
  const sharedAttributes = {
    position: 'absolute',
    top: 0,
    left: 0,
    height: '100%',
    width: '100%',
    objectFit: 'cover',
    aspectRatio: [1,1]
  }

  const imgConfig = [
    {
      type: 'lowRes',
      image: { src: backdrop_path ? tmdbImageUrl(backdrop_path, 'w185') : undefined },
      attributes : {
        alt: 'Blurred placeholder',
        filter: 'blur(20px) grayscale(100%)',
        "aria-hidden": true
      }

    },
    {
      type: 'highRes',
      image: tmdbImage(backdrop_path, 'profile', CREDIT_IMAGE_SIZES),
      attributes: {
        className: 'fade-in-image',
        filter:'grayscale(100%)',

      }
    }
  ]
    return (
      <Box position="relative" width="100%" rounded="full" overflow="hidden" role="group" aspectRatio={[1,1]}>
          <Box width="100%" height="100%" filter="blur(20px)" position="absolute" top="0" left="0" backgroundColor="grey.200"></Box>
          {
            imgConfig.map((i, index) => (
              <Image
                key={index}
                {...i.image}
                {...sharedAttributes}
                {...i.attributes} />
            ))
          }
      </Box>
    );
};

export default CreditImage;