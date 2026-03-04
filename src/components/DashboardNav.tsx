"use client";

import { signOut } from "next-auth/react";
import {
  AppBar,
  Box,
  Button,
  Container,
  Toolbar,
  Typography,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import Link from "@/components/Link";
import { useSession } from "next-auth/react";

export default function DashboardNav() {
  const { data: session } = useSession();

  return (
    <AppBar
      position="static"
      color="default"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: "divider" }}
    >
      <Toolbar sx={{ gap: 2, flexWrap: "wrap" }}>
        <Typography
          component={Link}
          href="/dashboard"
          variant="h6"
          fontWeight="bold"
          color="inherit"
          sx={{ textDecoration: "none", mr: 2 }}
        >
          Content Creator Dashboard
        </Typography>
        <Link href="/dashboard" style={{ color: "inherit", textDecoration: "none" }}>
          <Typography variant="body2" color="text.secondary">
            New Post
          </Typography>
        </Link>
        <Link href="/dashboard/collaborators" style={{ color: "inherit", textDecoration: "none" }}>
          <Typography variant="body2" color="text.secondary">
            Collaborators
          </Typography>
        </Link>
        <Link href="/dashboard/connected" style={{ color: "inherit", textDecoration: "none" }}>
          <Typography variant="body2" color="text.secondary">
            Connected Accounts
          </Typography>
        </Link>
        {(session?.user as { role?: string })?.role === "admin" && (
          <Link href="/dashboard/users" style={{ color: "inherit", textDecoration: "none" }}>
            <Typography variant="body2" color="text.secondary">
              Users
            </Typography>
          </Link>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            {session?.user?.email}
          </Typography>
          <Link href="/dashboard/settings" style={{ color: "inherit", textDecoration: "none" }}>
            <Typography variant="body2" color="text.secondary">
              Settings
            </Typography>
          </Link>
          <Button
            size="small"
            variant="outlined"
            startIcon={<LogoutIcon />}
            onClick={() => signOut({ callbackUrl: "/" })}
          >
            Sign out
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
