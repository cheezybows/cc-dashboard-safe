/**
 * Platform icons/logos component.
 */

import { Box, SxProps, Theme, Typography } from "@mui/material";

const platformIcons: Record<string, string> = {
  x: "/platform-icons/x.svg",
  twitter: "/platform-icons/twitter.svg",
  instagram: "/platform-icons/instagram.svg",
  youtube: "/platform-icons/youtube.svg",
  facebook: "/platform-icons/facebook.svg",
  reddit: "/platform-icons/reddit.svg",
  telegram: "/platform-icons/telegram.svg",
  tiktok: "/platform-icons/tiktok.svg",
  snapchat: "/platform-icons/snapchat.svg",
};

export function PlatformIcon({ platformId, sx }: { platformId: string; sx?: SxProps<Theme> }) {
  const iconUrl = platformIcons[platformId.toLowerCase()];
  
  if (!iconUrl) {
    return (
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "primary.main",
          borderRadius: 1,
          ...sx,
        }}
      >
        <Typography
          variant="body2"
          sx={{
            fontSize: "1.2rem",
            fontWeight: "bold",
            color: "primary.contrastText",
          }}
        >
          {platformId.charAt(0).toUpperCase()}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={iconUrl}
      alt={platformId}
      sx={{
        width: 40,
        height: 40,
        objectFit: "contain",
        ...sx,
      }}
    />
  );
}
