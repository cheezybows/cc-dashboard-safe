"use client";

import { useState } from "react";
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const sidebarContent = (
    <DashboardSidebar onNavigate={!isDesktop ? () => setDrawerOpen(false) : undefined} />
  );

  return (
    <Box sx={{ display: "flex", height: "100dvh", minHeight: "100dvh", bgcolor: "#0B0B12", overflow: "hidden" }}>
      {isDesktop ? (
        <Box sx={{ width: 260, flexShrink: 0 }} aria-hidden="true">
          {sidebarContent}
        </Box>
      ) : (
        <Drawer
          anchor="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              width: 260,
              boxSizing: "border-box",
              bgcolor: "#141420",
            },
          }}
        >
          {sidebarContent}
        </Drawer>
      )}
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <DashboardHeader onMenuClick={() => setDrawerOpen(true)} showMenuButton={!isDesktop} />
        <Box
          component="main"
          sx={{
            flex: 1,
            p: { xs: 2, sm: 3 },
            overflow: "auto",
            pb: { xs: 3, sm: 4 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
