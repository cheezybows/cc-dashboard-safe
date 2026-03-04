"use client";

import { useCallback, useEffect, useState } from "react";
import { Box, Button, Chip, Divider, List, ListItem, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import Link from "@/components/Link";
import { PLATFORM_LABELS } from "@/lib/platforms";
import { alpha } from "@mui/material/styles";

interface Post {
  id: string;
  caption: string;
  hashtags: string[];
  platforms: string[];
  createdAt: string;
}

export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/posts");
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h5" component="h1" fontWeight="bold" color="text.primary">
          Previous Posts
        </Typography>
        <Button
          component={Link}
          href="/dashboard/new-post"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          sx={{
            boxShadow: "0 0 16px rgba(255, 46, 147, 0.4)",
            "&:hover": { boxShadow: "0 0 24px rgba(255, 46, 147, 0.5)" },
          }}
        >
          New Post
        </Button>
      </Box>

      {loading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : posts.length === 0 ? (
        <Box
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 14,
            bgcolor: "#141420",
            border: `1px solid ${alpha("#00E5FF", 0.12)}`,
            textAlign: "center",
          }}
        >
          <Typography variant="body1" color="text.secondary" gutterBottom>
            No posts yet. Create your first post to see it here.
          </Typography>
          <Button
            component={Link}
            href="/dashboard/new-post"
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            sx={{ mt: 1 }}
          >
            Create New Post
          </Button>
        </Box>
      ) : (
        <List
          sx={{
            bgcolor: "#141420",
            borderRadius: 14,
            border: `1px solid ${alpha("#00E5FF", 0.12)}`,
            overflow: "hidden",
          }}
        >
          {posts.map((post, index) => (
            <ListItem
              key={post.id}
              sx={{
                flexDirection: "column",
                alignItems: "stretch",
                py: 3,
                px: { xs: 2, sm: 3 },
                borderBottom: index < posts.length - 1 ? `1px solid ${alpha("#00E5FF", 0.08)}` : "none",
                "&:hover": {
                  bgcolor: alpha("#00E5FF", 0.03),
                },
                transition: "background-color 0.2s ease",
              }}
            >
              {/* Header: Date */}
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1.5 }}>
                <AccessTimeIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.8rem" }}>
                  {formatDate(post.createdAt)}
                </Typography>
              </Box>

              {/* Caption */}
              <Typography
                variant="body1"
                color="text.primary"
                sx={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  lineHeight: 1.7,
                  mb: 2,
                }}
              >
                {post.caption || "(no caption)"}
              </Typography>

              {/* Hashtags and Platforms */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                {/* Hashtags */}
                {post.hashtags && post.hashtags.length > 0 && (
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: "block", fontSize: "0.75rem" }}>
                      Hashtags
                    </Typography>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                      {post.hashtags.map((tag) => (
                        <Chip
                          key={tag}
                          label={`#${tag}`}
                          size="small"
                          variant="outlined"
                          sx={{
                            borderColor: alpha("#00E5FF", 0.4),
                            color: "#00E5FF",
                            fontSize: "0.75rem",
                            height: 24,
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {/* Platforms */}
                {post.platforms && post.platforms.length > 0 && (
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: "block", fontSize: "0.75rem" }}>
                      Platforms
                    </Typography>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                      {post.platforms.map((pid) => (
                        <Chip
                          key={pid}
                          label={PLATFORM_LABELS[pid as keyof typeof PLATFORM_LABELS] ?? pid}
                          size="small"
                          variant="outlined"
                          sx={{
                            borderColor: alpha("#FF2E93", 0.4),
                            color: "#FF2E93",
                            fontSize: "0.75rem",
                            height: 24,
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </Box>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}
