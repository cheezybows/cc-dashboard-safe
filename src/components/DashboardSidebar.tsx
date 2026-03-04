"use client";

import { usePathname } from "next/navigation";
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import PeopleIcon from "@mui/icons-material/People";
import LinkIcon from "@mui/icons-material/Link";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import Link from "@/components/Link";
import { useSession } from "next-auth/react";
import { alpha } from "@mui/material/styles";

const navItems: { href: string; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
  { href: "/dashboard", label: "Dashboard", icon: <DashboardIcon /> },
  { href: "/dashboard/new-post", label: "New Post", icon: <AddCircleOutlineIcon /> },
  { href: "/dashboard/collaborators", label: "Collaborators", icon: <PeopleIcon /> },
  { href: "/dashboard/connected", label: "Connected Accounts", icon: <LinkIcon /> },
  { href: "/dashboard/users", label: "Users", icon: <PersonIcon />, adminOnly: true },
];

interface DashboardSidebarProps {
  onNavigate?: () => void;
}

export default function DashboardSidebar({ onNavigate }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === "admin";

  return (
    <Box
      sx={{
        position: "fixed",
        left: 0,
        top: 0,
        width: 260,
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        bgcolor: "#141420",
        borderRight: `1px solid ${alpha("#00E5FF", 0.12)}`,
        py: 2,
        zIndex: 1100,
      }}
    >
      <Typography
        variant="h6"
        fontWeight="bold"
        sx={{ px: 2, mb: 2, color: "#FF2E93" }}
      >
        CC Dashboard
      </Typography>
      <List disablePadding>
        {navItems
          .filter((item) => !item.adminOnly || isAdmin)
          .map((item) => {
            const isActive = pathname === item.href;
            return (
              <ListItem key={item.href} disablePadding sx={{ px: 1.5, mb: 0.5 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  selected={isActive}
                  onClick={onNavigate}
                  sx={{
                    borderRadius: 2,
                    "&.Mui-selected": {
                      bgcolor: alpha("#FF2E93", 0.15),
                      borderLeft: "2px solid #FF2E93",
                      borderTopLeftRadius: 0,
                      borderBottomLeftRadius: 0,
                      ml: 0.5,
                    },
                    "&.Mui-selected:hover": {
                      bgcolor: alpha("#FF2E93", 0.2),
                    },
                    "&:hover": {
                      bgcolor: alpha("#00E5FF", 0.08),
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: isActive ? "#FF2E93" : "text.secondary" }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: "0.9rem" }} />
                </ListItemButton>
              </ListItem>
            );
          })}
      </List>
      <Box sx={{ mt: "auto", px: 1.5 }}>
        <ListItemButton
          component={Link}
          href="/dashboard/settings"
          onClick={onNavigate}
          sx={{ borderRadius: 2, "&:hover": { bgcolor: alpha("#00E5FF", 0.08) } }}
        >
          <ListItemIcon sx={{ minWidth: 40 }}><SettingsIcon /></ListItemIcon>
          <ListItemText primary="Settings" primaryTypographyProps={{ fontSize: "0.9rem" }} />
        </ListItemButton>
      </Box>
    </Box>
  );
}
