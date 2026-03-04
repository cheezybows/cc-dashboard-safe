"use client";

import { Box, Card, CardContent, SvgIconProps, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

type StatsVariant = "earnings" | "subscribers" | "growth" | "engagement";

interface StatsCardProps {
  title: string;
  value: string;
  subtitle?: string;
  variant?: StatsVariant;
  icon?: React.ReactElement<SvgIconProps>;
}

const variantStyles: Record<
  StatsVariant,
  { color: string; glowColor: string; borderColor: string }
> = {
  earnings: { color: "#22C55E", glowColor: "rgba(34, 197, 94, 0.3)", borderColor: "rgba(34, 197, 94, 0.2)" },
  subscribers: { color: "#00E5FF", glowColor: "rgba(0, 229, 255, 0.25)", borderColor: "rgba(0, 229, 255, 0.2)" },
  growth: { color: "#00E5FF", glowColor: "rgba(0, 229, 255, 0.25)", borderColor: "rgba(0, 229, 255, 0.2)" },
  engagement: { color: "#FF2E93", glowColor: "rgba(255, 46, 147, 0.25)", borderColor: "rgba(255, 46, 147, 0.2)" },
};

export default function StatsCard({ title, value, subtitle, variant = "engagement", icon }: StatsCardProps) {
  const styles = variantStyles[variant];

  return (
    <Card
      sx={{
        borderRadius: 14,
        bgcolor: "#141420",
        border: `1px solid ${styles.borderColor}`,
        transition: "border-color 0.2s, box-shadow 0.2s",
        "&:hover": {
          borderColor: alpha(styles.color, 0.4),
          boxShadow: `0 0 20px ${styles.glowColor}`,
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}>
          <Typography variant="subtitle2" color="text.secondary">
            {title}
          </Typography>
          {icon && (
            <Box sx={{ color: styles.color, opacity: 0.9 }}>
              {icon}
            </Box>
          )}
        </Box>
        <Typography
          variant="h4"
          fontWeight="bold"
          sx={{ color: styles.color }}
        >
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
