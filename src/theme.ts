"use client";

import { createTheme, alpha } from "@mui/material/styles";

const primaryMain = "#FF2E93";
const secondaryMain = "#00E5FF";
const successMain = "#22C55E";
const bgDefault = "#0B0B12";
const bgPaper = "#141420";
const textPrimary = "#FFFFFF";
const textSecondary = "#94A3B8";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: primaryMain,
      light: alpha(primaryMain, 0.9),
      dark: alpha(primaryMain, 0.7),
      contrastText: textPrimary,
    },
    secondary: {
      main: secondaryMain,
      light: alpha(secondaryMain, 0.9),
      dark: alpha(secondaryMain, 0.7),
      contrastText: bgDefault,
    },
    success: {
      main: successMain,
    },
    background: {
      default: bgDefault,
      paper: bgPaper,
    },
    text: {
      primary: textPrimary,
      secondary: textSecondary,
    },
  },
  shadows: [
    "none",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
    "0 0 12px rgba(255, 46, 147, 0.2)",
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 10,
        },
        containedPrimary: {
          boxShadow: "0 0 16px rgba(255, 46, 147, 0.4)",
          "&:hover": {
            boxShadow: "0 0 24px rgba(255, 46, 147, 0.5)",
          },
        },
        containedSecondary: {
          boxShadow: "0 0 12px rgba(0, 229, 255, 0.3)",
          "&:hover": {
            boxShadow: "0 0 20px rgba(0, 229, 255, 0.4)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: bgPaper,
          borderRadius: 14,
          border: `1px solid ${alpha(secondaryMain, 0.15)}`,
          "&:hover": {
            borderColor: alpha(secondaryMain, 0.25),
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: bgPaper,
          borderRadius: 14,
          border: `1px solid ${alpha(secondaryMain, 0.12)}`,
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          paddingTop: 24,
          "&:first-of-type": {
            paddingTop: 24,
          },
        },
      },
    },
  },
});

export default theme;
