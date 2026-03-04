"use client";

import { Suspense, useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Container,
  TextField,
  Typography,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

function LoginForm() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

  useEffect(() => {
    if (status === "authenticated" && session) {
      router.push(callbackUrl);
      router.refresh();
    }
  }, [status, session, router, callbackUrl]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email or password");
        setLoading(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <main style={{ minHeight: "100vh", backgroundColor: "#0B0B12" }}>
        <Container maxWidth="xs" sx={{ py: 8, textAlign: "center" }}>
          <Typography color="text.secondary">Loading…</Typography>
        </Container>
      </main>
    );
  }

  if (status === "authenticated") {
    return null;
  }

  return (
    <main style={{ minHeight: "100vh", minHeight: "100dvh", backgroundColor: "#0B0B12" }}>
      <Container maxWidth="xs" sx={{ py: { xs: 4, sm: 6, md: 8 }, px: 2 }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
          }}
        >
          <LockOutlinedIcon sx={{ fontSize: 48, color: "#FF2E93" }} />
          <Typography variant="h5" component="h1" fontWeight="bold">
            Content Creator Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mb: 2 }}>
            Sign in to continue
          </Typography>

          <Box component="form" onSubmit={handleSubmit} sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
            {error && (
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            )}
            <TextField
              fullWidth
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
            <TextField
              fullWidth
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </Box>
        </Box>
      </Container>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <main>
        <Container maxWidth="xs" sx={{ py: 8, textAlign: "center" }}>
          <Typography color="text.secondary">Loading…</Typography>
        </Container>
      </main>
    }>
      <LoginForm />
    </Suspense>
  );
}
