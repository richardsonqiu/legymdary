import { ApiClientError } from "@legymdary/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Button, Card, Logo, Text, TextField } from "../src/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TermsTick } from "../src/account/Consent";
import { useAuth } from "../src/auth";
import { GoogleSignInError, googleSignIn } from "../src/googleSignIn";
import { useTheme } from "../src/theme";

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  // Like the web LoginForm: one screen to sign in or create an account.
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const signingUp = mode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy || !email.trim() || !password || (signingUp && !agreed)) return;
    if (signingUp && password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    setError(null);
    try {
      if (signingUp) await signUp(email.trim(), password);
      else await signIn(email.trim(), password);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  async function google() {
    if (busy || !googleSignIn) return;
    setBusy(true);
    setError(null);
    try {
      const idToken = await googleSignIn.getIdToken();
      if (idToken) await signInWithGoogle(idToken);
      else setBusy(false); // cancelled: not an error
    } catch (e) {
      setError(
        e instanceof ApiClientError && e.status === 401
          ? "No One Up account is linked to this Google account. Sign in with Google on the website once, then try again."
          : e instanceof GoogleSignInError || e instanceof ApiClientError
            ? e.message
            : "Something went wrong. Try again.",
      );
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: t.page }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
      >
        {/* Same layout as the web LoginForm: centred column, max-w-sm, form inside a Card. */}
        <View style={{ width: "100%", maxWidth: 384 }}>
          <View style={{ marginBottom: 24, alignItems: "center" }}>
            <Logo size={36} />
            <Text accessibilityRole="header" style={{ marginTop: 16, fontSize: 24, fontWeight: "600", letterSpacing: -0.4, color: t.text }}>
              {signingUp ? "Create your account" : "Welcome back"}
            </Text>
            <Text style={{ marginTop: 4, fontSize: 14, color: t.muted2 }}>{signingUp ? "Start tracking your workouts." : "Sign in to your gym diary."}</Text>
          </View>

          <Card style={{ gap: 16 }}>
            {googleSignIn ? (
              <>
                <Button title="Continue with Google" disabled={busy} onPress={google} />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
                  <Text style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.3, color: t.dark ? "#6f6f6b" : "#8a8a85" }}>or</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
                </View>
              </>
            ) : null}

            <View style={{ gap: 12 }}>
              <TextField
                label="Email"
                placeholder="you@example.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
              />
              <TextField
                label="Password"
                placeholder={signingUp ? "At least 8 characters" : "••••••••"}
                secureTextEntry
                autoComplete={signingUp ? "new-password" : "current-password"}
                textContentType={signingUp ? "newPassword" : "password"}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={submit}
              />
              {signingUp ? <TermsTick on={agreed} onChange={setAgreed} /> : null}
              {error ? (
                <Text accessibilityRole="alert" style={{ fontSize: 14, color: t.dark ? "#c4c4bf" : "#42423f" }}>
                  {error}
                </Text>
              ) : null}
              <Button title={signingUp ? "Create account" : "Sign in"} loading={busy} disabled={!email.trim() || !password || (signingUp && !agreed)} onPress={submit} />
            </View>
          </Card>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setMode(signingUp ? "signin" : "signup");
              setError(null);
            }}
            style={{ marginTop: 16, minHeight: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ fontSize: 14, color: t.muted2 }}>
              {signingUp ? "Already have an account? " : "Don't have an account? "}
              <Text style={{ fontSize: 14, fontWeight: "600", color: t.text }}>{signingUp ? "Sign in" : "Create one"}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
