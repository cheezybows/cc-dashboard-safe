"use client";

import { signOut } from "next-auth/react";
import { Box, Button, IconButton, Toolbar, Typography } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import { useSession } from "next-auth/react";
import { alpha } from "@mui/material/styles";

interface DashboardHeaderProps {
  onMenuClick?: () => void;
  showMenuButton?: boolean;
}

export default function DashboardHeader({ onMenuClick, showMenuButton }: DashboardHeaderProps) {
  const { data: session } = useSession();

  return (
    <Toolbar
      sx={{
        minHeight: { xs: 56, sm: 64 },
        px: { xs: 2, sm: 3 },
        borderBottom: `1px solid ${alpha("#00E5FF", 0.12)}`,
        bgcolor: "#0B0B12",
      }}
    >
      {showMenuButton && (
        <IconButton
          edge="start"
          color="inherit"
          aria-label="Open menu"
          onClick={onMenuClick}
          sx={{ mr: 1 }}
        >
          <MenuIcon />
        </IconButton>
      )}
      <Typography
        variant="h6"
        fontWeight="bold"
        sx={{
          color: "text.primary",
          fontSize: { xs: "1rem", sm: "1.25rem" },
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        CC Dashboard
      </Typography>
      <Box sx={{ flexGrow: 1 }} />
      <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 }, flexShrink: 0 }}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ display: { xs: "none", sm: "block" }, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }}
        >
          {session?.user?.email}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          color="secondary"
          startIcon={<LogoutIcon />}
          onClick={() => signOut({ callbackUrl: "/" })}
          sx={{
            borderColor: alpha("#00E5FF", 0.5),
            color: "#00E5FF",
            "&:hover": {
              borderColor: "#00E5FF",
              bgcolor: alpha("#00E5FF", 0.08),
            },
          }}
        >
          Sign out
        </Button>
      </Box>
    </Toolbar>
  );
}
