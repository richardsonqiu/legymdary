import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useFonts } from "expo-font";
import { View } from "react-native";
import { GEIST_FONTS, SHARE_FACES } from "../src/ui/fonts";
import { Button } from "../src/ui/Button";
import { DialogHost } from "../src/ui/confirm";
import { Text } from "../src/ui/Text";
import { LaunchScreen } from "../src/ui/Logo";
import { AuthProvider, useAuth } from "../src/auth";
import { ThemeProvider, useTheme } from "../src/theme";

void SplashScreen.preventAutoHideAsync();

function Routes() {
  const { ready: authReady, user, offline, retry } = useAuth();
  const theme = useTheme();
  // Keep the native splash up until Geist is loaded, so text never flashes in another font.
  const [fontsLoaded, fontError] = useFonts({ ...GEIST_FONTS, ...SHARE_FACES });
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    if (fontsReady) void SplashScreen.hideAsync();
  }, [fontsReady]);

  if (!fontsReady) return null;
  // Signing in can wait on the network (first open, server waking up): show the
  // same logo and slogan with a loading bar instead of a frozen splash.
  if (!authReady) {
    return (
      <>
        <StatusBar style={theme.dark ? "light" : "dark"} />
        <LaunchScreen />
      </>
    );
  }
  if (offline && !user) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.page, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 }}>
        <StatusBar style={theme.dark ? "light" : "dark"} />
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700" }}>Can't reach the server</Text>
        <Text style={{ color: theme.muted, textAlign: "center" }}>Check your connection. You are still signed in.</Text>
        <Button title="Retry" onPress={() => void retry()} />
      </View>
    );
  }
  return (
    <>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.page } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="timeline" />
          <Stack.Screen name="recap" options={{ animation: "fade", gestureEnabled: false }} />
          <Stack.Screen name="share" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="account" />
          <Stack.Screen name="goals" />
          <Stack.Screen name="badges" />
          <Stack.Screen name="garmin" />
          <Stack.Screen name="health" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes />
        <DialogHost />
      </AuthProvider>
    </ThemeProvider>
  );
}
