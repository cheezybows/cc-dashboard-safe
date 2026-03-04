"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { ALL_PLATFORMS, PLATFORM_LABELS } from "@/lib/platforms";
import type { PlatformId } from "@/lib/types";

interface Collaborator {
  id: string;
  userId: string;
  displayName: string;
  usernames: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export default function CollaboratorsPage() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Collaborator | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Collaborator | null>(null);
  const [formDisplayName, setFormDisplayName] = useState("");
  const [formUsernames, setFormUsernames] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("");

  const filteredCollaborators = collaborators.filter((c) => {
    const matchesSearch =
      !searchQuery.trim() ||
      c.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      Object.values(c.usernames || {}).some((u) =>
        u.toLowerCase().includes(searchQuery.toLowerCase())
      );
    const matchesPlatform =
      !platformFilter ||
      (c.usernames?.[platformFilter] ?? "").trim() !== "";
    return matchesSearch && matchesPlatform;
  });

  const fetchCollaborators = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/collaborators");
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setCollaborators(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load collaborators");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollaborators();
  }, [fetchCollaborators]);

  const openAdd = () => {
    setEditing(null);
    setFormDisplayName("");
    setFormUsernames({});
    setModalOpen(true);
  };

  const openEdit = (c: Collaborator) => {
    setEditing(c);
    setFormDisplayName(c.displayName);
    setFormUsernames(c.usernames || {});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFormDisplayName("");
    setFormUsernames({});
  };

  const handleSave = async () => {
    if (!formDisplayName.trim()) return;
    try {
      setError(null);
      const body = {
        displayName: formDisplayName.trim(),
        usernames: formUsernames,
      };
      if (editing) {
        const res = await fetch(`/api/collaborators/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(await res.text());
      } else {
        const res = await fetch("/api/collaborators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(await res.text());
      }
      closeModal();
      await fetchCollaborators();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      setError(null);
      const res = await fetch(`/api/collaborators/${deleteConfirm.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(await res.text());
      setDeleteConfirm(null);
      await fetchCollaborators();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const setUsername = (platformId: PlatformId, value: string) => {
    setFormUsernames((prev) => {
      const next = { ...prev };
      if (value.trim()) {
        next[platformId] = value.trim();
      } else {
        delete next[platformId];
      }
      return next;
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
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h5" component="h1" fontWeight="bold" gutterBottom>
            Collaborators
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Add, edit, or remove collaborators. Each collaborator has usernames per platform.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add Collaborator
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {!loading && collaborators.length > 0 && (
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, mb: 2 }}>
          <TextField
            size="small"
            placeholder="Search by name or username…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ flex: 1, minWidth: 200 }}
          />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Filter by platform</InputLabel>
            <Select
              value={platformFilter}
              label="Filter by platform"
              onChange={(e) => setPlatformFilter(e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              {ALL_PLATFORMS.map((pid) => (
                <MenuItem key={pid} value={pid}>
                  {PLATFORM_LABELS[pid as PlatformId]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}

      {loading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : collaborators.length === 0 ? (
        <Typography color="text.secondary">
          No collaborators yet. Click &quot;Add Collaborator&quot; to add one.
        </Typography>
      ) : filteredCollaborators.length === 0 ? (
        <Typography color="text.secondary">
          No collaborators match your search.
        </Typography>
      ) : (
        <List sx={{ bgcolor: "background.paper", borderRadius: 1, border: 1, borderColor: "divider" }}>
          {filteredCollaborators.map((c) => (
            <ListItem
              key={c.id}
              secondaryAction={
                <Box sx={{ display: "flex", gap: 0.5 }}>
                  <IconButton
                    edge="end"
                    onClick={(e) => { e.stopPropagation(); openEdit(c); }}
                    aria-label={`View/Edit ${c.displayName}`}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    edge="end"
                    onClick={(e) => { e.stopPropagation(); setDeleteConfirm(c); }}
                    aria-label={`Delete ${c.displayName}`}
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              }
              disablePadding
            >
              <ListItemButton onClick={() => openEdit(c)}>
                <ListItemText primary={c.displayName} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onClose={closeModal} maxWidth="sm" fullWidth sx={{ "& .MuiDialog-paper": { m: { xs: 2, sm: 4 }, maxHeight: "calc(100% - 32px)" } }}>
        <DialogTitle>{editing ? "View / Edit Collaborator" : "Add Collaborator"}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 3, pb: 2, overflowY: "auto" }}>
          <TextField
            autoFocus
            label="Display name"
            value={formDisplayName}
            onChange={(e) => setFormDisplayName(e.target.value)}
            placeholder="e.g. Jane or Creator XYZ"
            fullWidth
            required
          />
          <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 1 }}>
            Usernames per platform (leave blank if not on that platform)
          </Typography>
          {ALL_PLATFORMS.map((platformId) => (
            <TextField
              key={platformId}
              label={PLATFORM_LABELS[platformId]}
              value={formUsernames[platformId] ?? ""}
              onChange={(e) => setUsername(platformId, e.target.value)}
              placeholder={`@handle or username`}
              fullWidth
              size="small"
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeModal}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!formDisplayName.trim()}>
            {editing ? "Save" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete collaborator?</DialogTitle>
        <DialogContent>
          <Typography>
            This will permanently delete {deleteConfirm?.displayName}. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
