"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Checkbox,
  FormControlLabel,
  IconButton,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { MAINSTREAM_PLATFORMS } from "@/lib/types";
import type { PlatformId } from "@/lib/types";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import PublishIcon from "@mui/icons-material/Publish";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Chip from "@mui/material/Chip";
import Link from "@/components/Link";
import ImageIcon from "@mui/icons-material/Image";
import VideoFileIcon from "@mui/icons-material/VideoFile";
import { alpha } from "@mui/material/styles";

interface MediaItemState {
  id: string;
  file: File;
  freePreview: boolean;
}

interface Collaborator {
  id: string;
  displayName: string;
  usernames: Record<string, string>;
}

const PLATFORM_NAMES: Record<string, string> = {
  x: "X (Twitter)",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  reddit: "Reddit",
  telegram: "Telegram",
  tiktok: "TikTok",
  snapchat: "Snapchat",
};

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return <ImageIcon />;
  if (mimeType.startsWith("video/")) return <VideoFileIcon />;
  return <ImageIcon />;
}

export default function NewPostPage() {
  const [mediaItems, setMediaItems] = useState<MediaItemState[]>([]);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagInput, setHashtagInput] = useState("");
  const [contentRating, setContentRating] = useState<"sfw" | "nsfw">("nsfw");
  const [priceDollars, setPriceDollars] = useState<string>("");
  const [taggedCollaboratorIds, setTaggedCollaboratorIds] = useState<string[]>([]);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [connections, setConnections] = useState<Record<string, unknown>>({});
  const [selectedPlatformIds, setSelectedPlatformIds] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{ success: boolean; error?: string; platformId: string }[] | null>(null);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("12:00");
  const fileInputRef = useRef<HTMLInputElement>(null);


  // Connected platforms available based on SFW/NSFW
  const availablePlatformIds = Object.keys(connections).filter((id) =>
    contentRating === "sfw"
      ? true
      : !MAINSTREAM_PLATFORMS.includes(id as PlatformId)
  );

  useEffect(() => {
    fetch("/api/collaborators")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCollaborators(data))
      .catch(() => setCollaborators([]));
  }, []);

  useEffect(() => {
    fetch("/api/connected-accounts")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => setConnections(data))
      .catch(() => setConnections({}));
  }, []);

  const togglePlatform = (platformId: string) => {
    setSelectedPlatformIds((prev) =>
      prev.includes(platformId) ? prev.filter((p) => p !== platformId) : [...prev, platformId]
    );
  };

  const selectAllPlatforms = () => setSelectedPlatformIds([...availablePlatformIds]);
  const deselectAllPlatforms = () => setSelectedPlatformIds([]);

  // When content rating or connections change, drop selected platforms no longer available
  useEffect(() => {
    setSelectedPlatformIds((prev) =>
      prev.filter(
        (id) =>
          connections[id] &&
          (contentRating === "sfw" || !MAINSTREAM_PLATFORMS.includes(id as PlatformId))
      )
    );
  }, [contentRating, connections]);

  const taggedCollaborators = collaborators.filter((c) => taggedCollaboratorIds.includes(c.id));

  const addFiles = useCallback((files: FileList | File[] | null) => {
    if (!files?.length) return;
    const fileList = Array.isArray(files) ? files : Array.from(files);
    const accepted = fileList.filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (!accepted.length) return;

    const newItems: MediaItemState[] = accepted.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      freePreview: false,
    }));

    setMediaItems((prev) => [...prev, ...newItems]);

    newItems.forEach((item) => {
      if (item.file.type.startsWith("image/")) {
        const url = URL.createObjectURL(item.file);
        setPreviewUrls((prev) => ({ ...prev, [item.id]: url }));
      }
    });
  }, []);

  const removeMedia = useCallback((id: string) => {
    setMediaItems((prev) => prev.filter((m) => m.id !== id));
    setPreviewUrls((prev) => {
      const url = prev[id];
      if (url) URL.revokeObjectURL(url);
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const setMediaFreePreview = useCallback((id: string, freePreview: boolean) => {
    setMediaItems((prev) =>
      prev.map((m) => (m.id === id ? { ...m, freePreview } : m))
    );
  }, []);

  const addHashtag = () => {
    const tag = hashtagInput.replace(/^#/, "").trim();
    if (tag && !hashtags.includes(tag)) {
      setHashtags([...hashtags, tag]);
      setHashtagInput("");
    }
  };

  const removeHashtag = (tag: string) => {
    setHashtags(hashtags.filter((t) => t !== tag));
  };

  const handlePublish = async (scheduled: boolean) => {
    if (mediaItems.length === 0 || selectedPlatformIds.length === 0) return;
    if (scheduled && scheduleEnabled) {
      const dateStr = scheduleDate.trim();
      const timeStr = scheduleTime.trim();
      if (!dateStr || !timeStr) return;
      const scheduledFor = new Date(`${dateStr}T${timeStr}`);
      if (isNaN(scheduledFor.getTime()) || scheduledFor <= new Date()) {
        setPublishResult([{ success: false, error: "Choose a future date and time", platformId: "unknown" }]);
        return;
      }
    }
    setPublishing(true);
    setPublishResult(null);
    try {
      const formData = new FormData();
      mediaItems.forEach((item) => formData.append("media", item.file));
      formData.append("caption", caption);
      formData.append("hashtags", JSON.stringify(hashtags));
      formData.append("contentRating", contentRating);
      formData.append("freePreview", String(mediaItems.some((m) => m.freePreview)));
      formData.append("freePreviewPerMedia", JSON.stringify(mediaItems.map((m) => m.freePreview)));
      if (priceDollars) formData.append("priceDollars", priceDollars);
      formData.append("platforms", JSON.stringify(selectedPlatformIds));
      formData.append("taggedCollaboratorIds", JSON.stringify(taggedCollaboratorIds));

      if (scheduleEnabled && scheduleDate && scheduleTime) {
        const scheduledFor = new Date(`${scheduleDate}T${scheduleTime}`);
        formData.append("scheduledFor", scheduledFor.toISOString());
      }

      const res = await fetch("/api/publish", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setPublishResult([{ success: false, error: data.error || "Publish failed", platformId: "unknown" }]);
        return;
      }

      if (data.scheduled) {
        setPublishResult([{ success: true, platformId: "scheduled", error: `Scheduled for ${new Date(data.scheduledFor).toLocaleString()}` }]);
        setMediaItems([]);
        setCaption("");
        setHashtags([]);
        setPriceDollars("");
        setTaggedCollaboratorIds([]);
        setSelectedPlatformIds([]);
        setPreviewUrls({});
        setScheduleDate("");
        setScheduleTime("12:00");
        return;
      }

      const results = (data.results ?? []) as { platformId: string; success: boolean; error?: string }[];
      setPublishResult(results);
      if (results.every((r) => r.success)) {
        setMediaItems([]);
        setCaption("");
        setHashtags([]);
        setPriceDollars("");
        setTaggedCollaboratorIds([]);
        setSelectedPlatformIds([]);
        setPreviewUrls({});
      }
    } catch (err) {
      setPublishResult([{ success: false, error: err instanceof Error ? err.message : "Publish failed", platformId: "unknown" }]);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3, maxWidth: "100%" }}>
      <Typography variant="h5" component="h1" fontWeight="bold" color="text.primary" sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
        Create New Post
      </Typography>

      {/* Media upload */}
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Media (images / video)
        </Typography>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          style={{ display: "none" }}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Paper
          variant="outlined"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            addFiles(e.dataTransfer.files);
          }}
          sx={{
            p: { xs: 3, sm: 4 },
            textAlign: "center",
            borderStyle: "dashed",
            borderWidth: 2,
            bgcolor: alpha("#141420", 0.6),
            borderColor: alpha("#00E5FF", 0.2),
            cursor: "pointer",
            "&:hover": { borderColor: alpha("#00E5FF", 0.4), bgcolor: alpha("#141420", 0.8) },
          }}
        >
          <Typography color="text.secondary">
            Click or drag and drop to add media (images or video)
          </Typography>
        </Paper>

        {mediaItems.length > 0 && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 2 }}>
            {mediaItems.map((item) => (
              <Card
                key={item.id}
                variant="outlined"
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  bgcolor: "#141420",
                  border: `1px solid ${alpha("#00E5FF", 0.15)}`,
                }}
              >
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    bgcolor: alpha("#0B0B12", 0.5),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {previewUrls[item.id] ? (
                    <Box
                      component="img"
                      src={previewUrls[item.id]}
                      alt=""
                      sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    getFileIcon(item.file.type)
                  )}
                </Box>
                <CardContent sx={{ flex: 1, py: 1, "&:last-child": { pb: 1 } }}>
                  <Typography variant="body2" fontWeight="medium" noWrap>
                    {item.file.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {(item.file.size / 1024).toFixed(1)} KB
                  </Typography>
                </CardContent>
                <CardActions sx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", px: 1, py: 0 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={item.freePreview}
                        onChange={(e) => setMediaFreePreview(item.id, e.target.checked)}
                      />
                    }
                    label={<Typography variant="caption">Free preview</Typography>}
                  />
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeMedia(item.id);
                    }}
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </CardActions>
              </Card>
            ))}
          </Box>
        )}
      </Box>

      {/* Caption */}
      <TextField
        fullWidth
        label="Caption"
        multiline
        rows={4}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Write your caption..."
        variant="outlined"
      />

      {/* Hashtags */}
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Hashtags
        </Typography>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, mb: 1 }}>
          <TextField
            size="small"
            fullWidth
            value={hashtagInput}
            onChange={(e) => setHashtagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addHashtag())}
            placeholder="#tag or tag"
            variant="outlined"
          />
          <Button variant="outlined" color="secondary" onClick={addHashtag} startIcon={<AddIcon />} sx={{ minWidth: { xs: "100%", sm: 100 } }}>
            Add
          </Button>
        </Box>
        {hashtags.length > 0 && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {hashtags.map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                onDelete={() => removeHashtag(tag)}
                size="small"
                variant="outlined"
              />
            ))}
          </Box>
        )}
      </Box>

      {/* Content rating (SFW gate) */}
      <Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={contentRating === "sfw"}
              onChange={(e) => setContentRating(e.target.checked ? "sfw" : "nsfw")}
            />
          }
          label="This post is SFW (safe for mainstream platforms)"
        />
        {contentRating === "nsfw" && (
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
            Instagram, YouTube, TikTok, and Facebook are disabled until SFW.
          </Typography>
        )}
      </Box>

      {/* Collaborators */}
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Tag collaborators
        </Typography>
        {collaborators.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Add collaborators in{" "}
            <Link href="/dashboard/collaborators" style={{ color: "#00E5FF" }}>
              Collaborators
            </Link>{" "}
            to tag them in posts.
          </Typography>
        ) : (
          <Autocomplete
            multiple
            options={collaborators}
            value={taggedCollaborators}
            onChange={(_e, value) => setTaggedCollaboratorIds(value.map((c) => c.id))}
            getOptionLabel={(option) => option.displayName}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Search collaborators…"
                size="small"
              />
            )}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip
                  {...getTagProps({ index })}
                  key={option.id}
                  label={option.displayName}
                  size="small"
                  variant="outlined"
                />
              ))
            }
          />
        )}
      </Box>

      {/* Pricing */}
      <TextField
        label="Price (USD)"
        type="number"
        value={priceDollars}
        onChange={(e) => setPriceDollars(e.target.value)}
        placeholder="e.g. 5.98 or 100"
        inputProps={{ min: 0, step: 0.01 }}
        variant="outlined"
        sx={{ width: { xs: "100%", sm: 200 } }}
      />

      {/* Platform selector */}
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Platforms
        </Typography>
        {availablePlatformIds.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Connect accounts in{" "}
            <Link href="/dashboard/connected" style={{ color: "#00E5FF" }}>
              Connected Accounts
            </Link>{" "}
            to enable platforms.
            {contentRating === "nsfw" && (
              <> Mark as SFW to include Instagram, YouTube, TikTok, and Facebook.</>
            )}
          </Typography>
        ) : (
          <Box>
            <Box sx={{ display: "flex", gap: 1, mb: 1, flexWrap: "wrap" }}>
              <Button size="small" variant="outlined" onClick={selectAllPlatforms}>
                Select all
              </Button>
              <Button size="small" variant="outlined" onClick={deselectAllPlatforms}>
                Deselect all
              </Button>
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {availablePlatformIds.map((id) => (
                <FormControlLabel
                  key={id}
                  control={
                    <Checkbox
                      checked={selectedPlatformIds.includes(id)}
                      onChange={() => togglePlatform(id)}
                    />
                  }
                  label={PLATFORM_NAMES[id] ?? id}
                />
              ))}
            </Box>
          </Box>
        )}
      </Box>

      {/* Schedule for later */}
      <Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={scheduleEnabled}
              onChange={(e) => setScheduleEnabled(e.target.checked)}
            />
          }
          label="Schedule for later"
        />
        {scheduleEnabled && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mt: 1, alignItems: "center" }}>
            <TextField
              label="Date"
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: new Date().toISOString().slice(0, 10) }}
              size="small"
              sx={{
                minWidth: 160,
                "& input::-webkit-calendar-picker-indicator": {
                  filter: "invert(1)",
                  opacity: 0.8,
                },
              }}
            />
            <TextField
              label="Time"
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              InputLabelProps={{ shrink: true }}
              size="small"
              sx={{
                minWidth: 120,
                "& input::-webkit-calendar-picker-indicator": {
                  filter: "invert(1)",
                  opacity: 0.8,
                },
              }}
            />
          </Box>
        )}
      </Box>

      {/* Publish / Schedule */}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Button
          variant="contained"
          color="primary"
          size="large"
          startIcon={<PublishIcon />}
          onClick={() => handlePublish(false)}
          sx={{
            boxShadow: "0 0 16px rgba(255, 46, 147, 0.4)",
            "&:hover": { boxShadow: "0 0 24px rgba(255, 46, 147, 0.5)" },
          }}
          disabled={mediaItems.length === 0 || selectedPlatformIds.length === 0 || publishing}
        >
          {publishing ? "Publishing…" : "Publish now"}
        </Button>
        <Button
          variant="outlined"
          color="primary"
          size="large"
          startIcon={<ScheduleIcon />}
          onClick={() => {
            if (!scheduleEnabled) setScheduleEnabled(true);
            else handlePublish(true);
          }}
          disabled={
            mediaItems.length === 0 ||
            selectedPlatformIds.length === 0 ||
            publishing ||
            (scheduleEnabled && (!scheduleDate || !scheduleTime))
          }
        >
          {scheduleEnabled ? "Schedule post" : "Schedule for later"}
        </Button>
      </Box>

      {publishResult && publishResult.length > 0 && (
        <Box sx={{ mt: 2, p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Results
          </Typography>
          {publishResult.map((r) => (
            <Typography key={r.platformId} variant="body2" color={r.success ? "success.main" : "error.main"}>
              {r.platformId === "scheduled" ? r.error : `${PLATFORM_NAMES[r.platformId] ?? r.platformId}: ${r.success ? "Posted" : r.error ?? "Failed"}`}
            </Typography>
          ))}
        </Box>
      )}

      <Typography variant="caption" color="text.secondary" sx={{ mt: 3, display: "block" }}>
        By publishing, you acknowledge that you are responsible for adhering to each platform&apos;s
        Terms of Service and that content must comply with the rules of every site you post to.
      </Typography>
    </Box>
  );
}
