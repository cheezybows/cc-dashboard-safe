"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  CircularProgress,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import LinkIcon from "@mui/icons-material/Link";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { PlatformIcon } from "@/components/PlatformIcon";
import { OAUTH_PLATFORMS, CREDENTIALS_PLATFORMS } from "@/lib/platforms/config";

const platforms = [
  // OAuth platforms (mainstream social)
  { id: "x", name: "X (Twitter)", oauth: true, comingSoon: false },
  { id: "instagram", name: "Instagram", oauth: true, comingSoon: false },
  { id: "youtube", name: "YouTube", oauth: true, comingSoon: false },
  { id: "facebook", name: "Facebook", oauth: true, comingSoon: false },
  { id: "reddit", name: "Reddit", oauth: true, comingSoon: false },
  { id: "tiktok", name: "TikTok", oauth: true, comingSoon: false },
  { id: "snapchat", name: "Snapchat", oauth: true, comingSoon: false },
  // Credentials/API platforms (non-adult)
  { id: "telegram", name: "Telegram", oauth: false, comingSoon: false },
];

type ConnectionStatus = Record<
  string,
  { label?: string; connectedAt?: string } | undefined
>;

export default function ConnectedAccountsPage() {
  const [connections, setConnections] = useState<ConnectionStatus>({});
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<{
    platformId: string;
    name: string;
  } | null>(null);
  const [credentialsInput, setCredentialsInput] = useState("");
  const [credentialsSaving, setCredentialsSaving] = useState(false);
  // Telegram-specific state
  const [telegramBotToken, setTelegramBotToken] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");

  useEffect(() => {
    fetch("/api/connected-accounts")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => setConnections(data))
      .catch(() => setConnections({}))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const error = params.get("error");
    if (connected || error) {
      window.history.replaceState({}, "", "/dashboard/connected");
      if (connected) {
        fetch("/api/connected-accounts")
          .then((res) => (res.ok ? res.json() : {}))
          .then(setConnections);
      }
    }
  }, []);

  const handleConnect = (platformId: string, oauth: boolean, name: string) => {
    if (oauth) {
      window.location.href = `/api/connected-accounts/${platformId}/connect`;
    } else if (platformId === "telegram") {
      // Telegram: bot token + chat ID
      setTelegramBotToken("");
      setTelegramChatId("");
      setCredentialsModal({ platformId, name });
    } else {
      // Other credentials platforms
      setCredentialsInput("");
      setCredentialsModal({ platformId, name });
    }
  };

  // Only Telegram and OAuth flows remain in the safe build

  const handleSaveCredentials = async () => {
    if (!credentialsModal) return;

    setCredentialsSaving(true);
    try {
      let body: Record<string, string> = {};
      
      if (!credentialsModal) {
        setCredentialsSaving(false);
        return;
      }
      
      if (credentialsModal.platformId === "telegram") {
        // Telegram: bot token + chat ID
        if (!telegramBotToken.trim() || !telegramChatId.trim()) {
          setCredentialsSaving(false);
          return;
        }
        body = { botToken: telegramBotToken.trim(), chatId: telegramChatId.trim() };
      } else {
        // Other platforms: API key/auth token
        const input = credentialsInput.trim();
        if (!input) {
          setCredentialsSaving(false);
          return;
        }
        body = { apiKey: input };
      }

      const res = await fetch(
        `/api/connected-accounts/${credentialsModal.platformId}/credentials`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      if (res.ok) {
        setCredentialsModal(null);
        setCredentialsInput("");
        setTelegramBotToken("");
        setTelegramChatId("");
        const updated = await fetch("/api/connected-accounts")
          .then((r) => (r.ok ? r.json() : {}));
        setConnections(updated);
      }
    } finally {
      setCredentialsSaving(false);
    }
  };

  const handleDisconnect = async (platformId: string) => {
    setDisconnecting(platformId);
    try {
      const res = await fetch(`/api/connected-accounts/${platformId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConnections((prev) => {
          const next = { ...prev };
          delete next[platformId];
          return next;
        });
      }
    } finally {
      setDisconnecting(null);
    }
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" fontWeight="bold" gutterBottom>
        Connected Accounts
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Connect each platform you want to post to. OAuth platforms use sign-in;
        others use credentials or API keys.
      </Typography>
      {loading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : (
        <Grid container spacing={2}>
          {platforms.map((p) => {
            const conn = connections[p.id];
            const isConnected = Boolean(conn);

            return (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        mb: 1.5,
                      }}
                    >
                      <PlatformIcon platformId={p.id} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ lineHeight: 1.2 }}>
                          {p.name}
                        </Typography>
                      </Box>
                      {isConnected && (
                        <CheckCircleIcon
                          color="success"
                          sx={{ fontSize: 20 }}
                          titleAccess="Connected"
                        />
                      )}
                    </Box>
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                      {p.comingSoon ? (
                        <Chip
                          label="Coming Soon"
                          size="small"
                          color="default"
                          variant="outlined"
                        />
                      ) : (
                        <>
                          <Chip
                            label={p.oauth ? "OAuth" : "Credentials/API"}
                            size="small"
                            variant="outlined"
                          />
                          {isConnected && (
                            <Chip
                              label="Connected"
                              size="small"
                              color="success"
                              variant="outlined"
                            />
                          )}
                        </>
                      )}
                    </Box>
                    {conn?.label && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 1 }}
                      >
                        {conn.label}
                      </Typography>
                    )}
                  </CardContent>
                  <CardActions>
                    {isConnected ? (
                      <Button
                        size="small"
                        startIcon={<LinkOffIcon />}
                        variant="outlined"
                        color="error"
                        onClick={() => handleDisconnect(p.id)}
                        disabled={disconnecting === p.id}
                      >
                        {disconnecting === p.id ? "Disconnecting…" : "Disconnect"}
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        startIcon={<LinkIcon />}
                        variant="contained"
                        onClick={() => handleConnect(p.id, p.oauth, p.name)}
                        disabled={p.comingSoon}
                      >
                        {p.comingSoon ? "Coming Soon" : "Connect"}
                      </Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Dialog
        open={Boolean(credentialsModal)}
        onClose={() => !credentialsSaving && setCredentialsModal(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Connect {credentialsModal?.name}
        </DialogTitle>
        <DialogContent>
          {credentialsModal?.platformId === "onlyfans" ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {!ofAuthState ? (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Sign in with your OnlyFans account. Credentials are securely handled by onlyfansapi.com.
                  </Typography>
                  {ofAuthError && (
                    <Typography variant="body2" color="error" sx={{ p: 1, bgcolor: "error.light", borderRadius: 1 }}>
                      {ofAuthError}
                    </Typography>
                  )}
                  <TextField
                    label="OnlyFans Email"
                    fullWidth
                    type="email"
                    value={ofEmail}
                    onChange={(e) => setOfEmail(e.target.value)}
                    disabled={credentialsSaving}
                  />
                  <TextField
                    label="OnlyFans Password"
                    fullWidth
                    type="password"
                    value={ofPassword}
                    onChange={(e) => setOfPassword(e.target.value)}
                    disabled={credentialsSaving}
                  />
                  <FormControl fullWidth>
                    <InputLabel>Proxy Country</InputLabel>
                    <Select
                      value={ofProxyCountry}
                      onChange={(e) => setOfProxyCountry(e.target.value)}
                      label="Proxy Country"
                      disabled={credentialsSaving}
                    >
                      <MenuItem value="us">United States</MenuItem>
                      <MenuItem value="uk">United Kingdom</MenuItem>
                      <MenuItem value="de">Germany</MenuItem>
                      <MenuItem value="es">Spain</MenuItem>
                      <MenuItem value="fr">France</MenuItem>
                      <MenuItem value="it">Italy</MenuItem>
                    </Select>
                  </FormControl>
                </>
              ) : ofPolling ? (
                <Box sx={{ textAlign: "center", py: 3 }}>
                  <CircularProgress sx={{ mb: 2 }} />
                  <Typography variant="body2" color="text.secondary">
                    Authenticating... {of2FACode ? "Checking 2FA code..." : "Please wait"}
                  </Typography>
                </Box>
              ) : (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Enter the 2FA code sent to your device.
                  </Typography>
                  {ofAuthError && (
                    <Typography variant="body2" color="error" sx={{ p: 1, bgcolor: "error.light", borderRadius: 1 }}>
                      {ofAuthError}
                    </Typography>
                  )}
                  <TextField
                    label="2FA Code"
                    fullWidth
                    value={of2FACode}
                    onChange={(e) => setOf2FACode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    inputProps={{ maxLength: 6 }}
                    disabled={credentialsSaving}
                  />
                </>
              )}
            </Box>
          ) : credentialsModal?.platformId === "fansly" ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Alert severity="success" icon={false} sx={{ bgcolor: "success.dark", color: "success.contrastText" }}>
                <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>Secure Authentication</Typography>
                <Typography variant="caption">Credentials are encrypted end-to-end and used only for authentication.</Typography>
              </Alert>
              {fansly2FARequired ? (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Two-factor authentication required. Enter the code sent to{fanslyMaskedEmail ? ` ${fanslyMaskedEmail}` : " your email"}.
                  </Typography>
                  {fanslyAuthError && (
                    <Typography variant="body2" color="error" sx={{ p: 1, bgcolor: "error.light", borderRadius: 1 }}>
                      {fanslyAuthError}
                    </Typography>
                  )}
                  <TextField
                    label="2FA Code"
                    fullWidth
                    value={fansly2FACode}
                    onChange={(e) => setFansly2FACode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="00000"
                    inputProps={{ maxLength: 6 }}
                    disabled={credentialsSaving}
                  />
                </>
              ) : (
                <>
                  <TextField
                    label="Account Name"
                    fullWidth
                    value={fanslyAccountName}
                    onChange={(e) => setFanslyAccountName(e.target.value)}
                    placeholder="Enter account name"
                    disabled={credentialsSaving}
                  />
                  <TextField
                    label="Fansly Email"
                    fullWidth
                    type="email"
                    value={fanslyEmail}
                    onChange={(e) => setFanslyEmail(e.target.value)}
                    placeholder="Enter your Fansly Email"
                    disabled={credentialsSaving}
                  />
                  <TextField
                    label="Fansly Password"
                    fullWidth
                    type="password"
                    value={fanslyPassword}
                    onChange={(e) => setFanslyPassword(e.target.value)}
                    placeholder="Enter your Fansly Password"
                    disabled={credentialsSaving}
                  />
                  <FormControl fullWidth>
                    <InputLabel>Proxy Country</InputLabel>
                    <Select
                      value={fanslyProxyCountry}
                      onChange={(e) => setFanslyProxyCountry(e.target.value)}
                      label="Proxy Country"
                      disabled={credentialsSaving}
                    >
                      <MenuItem value="US">United States</MenuItem>
                      <MenuItem value="UK">United Kingdom</MenuItem>
                      <MenuItem value="DE">Germany</MenuItem>
                      <MenuItem value="ES">Spain</MenuItem>
                      <MenuItem value="FR">France</MenuItem>
                      <MenuItem value="IT">Italy</MenuItem>
                    </Select>
                  </FormControl>
                  {fanslyAuthError && (
                    <Typography variant="body2" color="error" sx={{ p: 1, bgcolor: "error.light", borderRadius: 1 }}>
                      {fanslyAuthError}
                    </Typography>
                  )}
                </>
              )}
            </Box>
          ) : credentialsModal?.platformId === "telegram" ? (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Connect your Telegram bot. Create a bot via @BotFather on Telegram, then add it to your channel as an admin.
              </Typography>
              <TextField
                label="Bot Token"
                fullWidth
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                disabled={credentialsSaving}
                sx={{ mb: 2 }}
              />
              <TextField
                label="Chat ID (Channel or Chat)"
                fullWidth
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="@yourchannel or -1001234567890"
                disabled={credentialsSaving}
                helperText="For channels, use @channelname or the numeric ID (e.g., -1001234567890)"
              />
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Enter your API key or auth token. Third-party services provide these; use at your own risk per platform ToS.
              </Typography>
              <TextField
                label="API Key / Auth Token"
                fullWidth
                value={credentialsInput}
                onChange={(e) => setCredentialsInput(e.target.value)}
                type="password"
                autoComplete="off"
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setCredentialsModal(null);
              setCredentialsInput("");
              setTelegramBotToken("");
              setTelegramChatId("");
            }}
            disabled={credentialsSaving}
          >
            Cancel
          </Button>
          {credentialsModal?.platformId === "telegram" ? (
            <Button
              variant="contained"
              onClick={handleSaveCredentials}
              disabled={!telegramBotToken.trim() || !telegramChatId.trim() || credentialsSaving}
            >
              {credentialsSaving ? "Saving…" : "Save"}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleSaveCredentials}
              disabled={!credentialsInput.trim() || credentialsSaving}
            >
              {credentialsSaving ? "Saving…" : "Save"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
