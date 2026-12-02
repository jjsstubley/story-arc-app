import { Box, Image } from "@chakra-ui/react";
import '~/styles.css'
import { tmdbImage, tmdbImageUrl, IMAGE_SIZES } from "~/shared/tmdb-image";

const MediaImage = ({backdrop_path, height = '600px', sizes = IMAGE_SIZES.main, loading} : {backdrop_path: string, height?: string, sizes?: string, loading?: 'lazy' | 'eager'}) => {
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
        image: { src: backdrop_path ? tmdbImageUrl(backdrop_path, 'w300') : undefined },
        attributes : {
          alt: 'Blurred placeholder',
          filter: 'blur(20px)',
          transform: "scale(1.05)",
          transition: "opacity 0.3s",
          "aria-hidden": true
        }

      },
      {
        type: 'highRes',
        image: tmdbImage(backdrop_path, 'backdrop', sizes),
        attributes: {
          className: 'fade-in-image',
          transition:"transform 20s ease",
          _hover: {
            transform: "scale(1.25)",
            cursor: "pointer",
          }
        }
      }
    ]
    return (
        <Box position="relative" width="100%" height={height} overflow="hidden" role="group">
            <Box width="100%" height="100%" filter="blur(20px)" position="absolute" top="0" left="0" backgroundColor="grey.200"></Box>
            {
              imgConfig.map((i, index) => (
                <Image
                  key={index}
                  {...i.image}
                  loading={loading}
                  {...sharedAttributes}
                  {...i.attributes} />
              ))
            }
        </Box>
    );
};

export default MediaImage;