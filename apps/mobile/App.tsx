import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from "@expo-google-fonts/inter";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono";
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
} from "lucide-react-native";
import { api, ApiError, tokenStore, type Me } from "./src/api";

// Same tokens as the web design copy. Amber is evidence and the one primary
// action, never decoration.
const C = {
  bg: "#12100D",
  surface: "#1A1712",
  raised: "#242019",
  overlay: "#2B261D",
  line: "#2E2A23",
  lineStrong: "#403A2F",
  text: "#F0EAE0",
  muted: "#B8AE9D",
  faint: "#948B7A",
  amber: "#E8A33D",
  amberInk: "#2A1A04",
  amberSoft: "#2E2110",
  amberLine: "#4D3816",
  red: "#E88B7D",
  redSoft: "#331D18",
  redLine: "#5C3229",
};
const F = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extra: "Inter_800ExtraBold",
  mono: "JetBrainsMono_500Medium",
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    JetBrainsMono_500Medium,
  });
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(true);

  const restore = useCallback(async () => {
    if (await tokenStore.get()) {
      try {
        setMe(await api.me());
      } catch {
        await tokenStore.clear();
      }
    }
    setChecking(false);
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  if (!fontsLoaded || checking) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        <View style={styles.skeletonWrap} accessibilityLabel="Loading">
          <View style={[styles.skeleton, { width: 180, height: 28 }]} />
          <View style={[styles.skeleton, { width: "100%", height: 120 }]} />
          <View style={[styles.skeleton, { width: "100%", height: 80 }]} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      {me ? (
        <Home me={me} onLogout={async () => { await api.logout(); setMe(null); }} />
      ) : (
        <Auth onDone={setMe} />
      )}
    </View>
  );
}

function Auth({ onDone }: { onDone: (me: Me) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const glide = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const signup = mode === "signup";

  function switchMode(next: "login" | "signup") {
    setMode(next);
    setError("");
    Animated.timing(glide, {
      toValue: next === "signup" ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }

  async function submit() {
    if (!email.trim() || password.length < 8) {
      setError("Enter your email and a password of at least 8 characters.");
      return;
    }
    setError("");
    setState("busy");
    try {
      const me = signup
        ? await api.signup(name.trim(), email.trim(), password)
        : await api.login(email.trim(), password);
      setState("done");
      setTimeout(() => onDone(me), 500);
    } catch (err) {
      setState("idle");
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      Animated.sequence(
        [-6, 6, -4, 4, 0].map((toValue) =>
          Animated.timing(shake, { toValue, duration: 55, useNativeDriver: true }),
        ),
      ).start();
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.authWrap} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <View style={styles.mark}>
            <Text style={styles.markText}>CM</Text>
          </View>
          <View>
            <Text style={styles.brand}>CodeMentor AI</Text>
            <Text style={styles.brandSub}>Learn a codebase, with citations.</Text>
          </View>
        </View>

        <Animated.View style={[styles.card, { transform: [{ translateX: shake }] }]}>
          <View style={styles.tabs} accessibilityRole="tablist">
            <Animated.View
              style={[
                styles.tabGlide,
                {
                  transform: [
                    {
                      translateX: glide.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 148],
                      }),
                    },
                  ],
                },
              ]}
            />
            {(["login", "signup"] as const).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === m }}
                onPress={() => switchMode(m)}
                style={styles.tab}
              >
                <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                  {m === "login" ? "Sign in" : "Create account"}
                </Text>
              </Pressable>
            ))}
          </View>

          {!!error && (
            <View style={styles.alert} accessibilityRole="alert">
              <Text style={styles.alertText}>{error}</Text>
            </View>
          )}

          {signup && (
            <>
              <Text style={styles.label}>Display name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={C.faint}
                autoComplete="name"
                maxLength={120}
              />
            </>
          )}
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={C.faint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
          />
          <Text style={styles.label}>Password</Text>
          <View>
            <TextInput
              style={[styles.input, { paddingRight: 48 }]}
              value={password}
              onChangeText={setPassword}
              placeholder={signup ? "At least 8 characters" : "Your password"}
              placeholderTextColor={C.faint}
              secureTextEntry={!show}
              autoComplete={signup ? "new-password" : "current-password"}
            />
            <Pressable
              onPress={() => setShow((s) => !s)}
              accessibilityLabel={show ? "Hide password" : "Show password"}
              style={styles.eye}
            >
              {show ? <EyeOff size={18} color={C.muted} /> : <Eye size={18} color={C.muted} />}
            </Pressable>
          </View>

          <Pressable
            onPress={submit}
            disabled={state !== "idle"}
            accessibilityRole="button"
            style={[styles.primary, state !== "idle" && styles.primaryBusy]}
          >
            {state === "done" && <Check size={18} color={C.amberInk} />}
            <Text style={styles.primaryText}>
              {state === "busy"
                ? "Working..."
                : state === "done"
                  ? signup
                    ? "Account created"
                    : "Signed in"
                  : signup
                    ? "Create account"
                    : "Sign in"}
            </Text>
          </Pressable>
          <Text style={styles.footnote}>
            {signup ? "Free plan included. No card, no key to bring." : "Same account as web."}
          </Text>
        </Animated.View>
        <Text style={styles.monoNote}>Every answer cited, or refused plainly.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TABS = [
  { label: "Home", icon: LayoutDashboard, active: true },
  { label: "Repos", icon: FolderGit2, active: false },
  { label: "Ask", icon: MessagesSquare, active: false },
  { label: "Learn", icon: GraduationCap, active: false },
];

function Home({ me, onLogout }: { me: Me; onLogout: () => void }) {
  const first = me.user.display_name.split(" ")[0];
  const stats: [string, number][] = [
    ["Questions used", me.allowance.questions_used],
    ["Diagrams used", me.allowance.diagrams_used],
    ["Sandbox runs", me.allowance.sandbox_runs_used],
    ["Credits", me.allowance.credit_balance + me.allowance.rolled_credit_balance],
  ];
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.homeWrap}>
        <View style={styles.homeHeader}>
          <View>
            <Text style={styles.h1}>{first ? `Welcome, ${first}` : "Welcome"}</Text>
            <Text style={styles.sub}>{me.user.email}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{me.user.plan} plan</Text>
          </View>
        </View>

        <View style={[styles.card, styles.empty]}>
          <View style={styles.emptyIcon}>
            <BookOpen size={22} color={C.amber} />
          </View>
          <Text style={styles.h2}>No repositories yet</Text>
          <Text style={[styles.sub, styles.center]}>
            Paste a public GitHub repository and CodeMentor will index it at a pinned commit, then
            answer with file and line citations.
          </Text>
          <Pressable
            disabled
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            style={[styles.primary, styles.primaryDisabled]}
          >
            <FolderGit2 size={18} color={C.amberInk} />
            <Text style={styles.primaryText}>Add repository</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Allowance</Text>
        <View style={styles.statGrid}>
          {stats.map(([label, value]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text style={styles.statValue}>{value}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.finePrint}>Free plan caps apply server-side before any model call.</Text>

        <Pressable onPress={onLogout} accessibilityRole="button" style={styles.logout}>
          <LogOut size={16} color={C.muted} />
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <View
            key={tab.label}
            accessibilityState={{ selected: tab.active, disabled: !tab.active }}
            style={styles.tabItem}
          >
            <tab.icon size={22} color={tab.active ? C.amber : C.faint} />
            <Text style={[styles.tabItemText, tab.active && { color: C.amber }]}>{tab.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: C.bg },
  skeletonWrap: { padding: 24, gap: 16, paddingTop: 72 },
  skeleton: { backgroundColor: C.raised, borderRadius: 12, opacity: 0.7 },
  authWrap: { flexGrow: 1, justifyContent: "center", padding: 20, maxWidth: 440, width: "100%", alignSelf: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  mark: { width: 42, height: 42, borderRadius: 11, backgroundColor: C.amber, alignItems: "center", justifyContent: "center" },
  markText: { fontFamily: F.extra, fontSize: 14, color: C.amberInk },
  brand: { fontFamily: F.bold, fontSize: 16, color: C.text },
  brandSub: { fontFamily: F.regular, fontSize: 13, color: C.muted },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 20 },
  tabs: { flexDirection: "row", backgroundColor: C.raised, borderRadius: 10, padding: 4, marginBottom: 18, position: "relative" },
  tabGlide: { position: "absolute", top: 4, left: 4, width: 148, height: 40, borderRadius: 8, backgroundColor: C.overlay, borderWidth: 1, borderColor: C.lineStrong },
  tab: { flex: 1, height: 40, alignItems: "center", justifyContent: "center" },
  tabText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  tabTextActive: { color: C.text },
  alert: { backgroundColor: C.redSoft, borderWidth: 1, borderColor: C.redLine, borderRadius: 10, padding: 12, marginBottom: 14 },
  alertText: { fontFamily: F.regular, fontSize: 13, color: C.red, lineHeight: 18 },
  label: { fontFamily: F.medium, fontSize: 13, color: C.text, marginBottom: 6 },
  input: {
    height: 48, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 10,
    backgroundColor: C.surface, color: C.text, fontFamily: F.regular, fontSize: 15,
    paddingHorizontal: 14, marginBottom: 14,
  },
  eye: { position: "absolute", right: 4, top: 4, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  primary: {
    height: 50, borderRadius: 10, backgroundColor: C.amber, flexDirection: "row", gap: 8,
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  primaryBusy: { opacity: 0.75 },
  primaryDisabled: { opacity: 0.45, alignSelf: "stretch" },
  primaryText: { fontFamily: F.semibold, fontSize: 15, color: C.amberInk },
  footnote: { fontFamily: F.regular, fontSize: 13, color: C.muted, textAlign: "center", marginTop: 14 },
  monoNote: { fontFamily: F.mono, fontSize: 12, color: C.faint, textAlign: "center", marginTop: 16 },
  homeWrap: { padding: 20, paddingTop: 56, paddingBottom: 110, maxWidth: 560, width: "100%", alignSelf: "center" },
  homeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 20 },
  h1: { fontFamily: F.bold, fontSize: 24, color: C.text, letterSpacing: -0.4 },
  h2: { fontFamily: F.bold, fontSize: 16, color: C.text },
  sub: { fontFamily: F.regular, fontSize: 14, color: C.muted, lineHeight: 20, marginTop: 2 },
  center: { textAlign: "center" },
  badge: { backgroundColor: C.amberSoft, borderWidth: 1, borderColor: C.amberLine, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontFamily: F.semibold, fontSize: 11, color: C.amber, textTransform: "capitalize" },
  empty: { alignItems: "center", paddingVertical: 32, gap: 8 },
  emptyIcon: { width: 46, height: 46, borderRadius: 999, backgroundColor: C.amberSoft, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  sectionTitle: { fontFamily: F.bold, fontSize: 14, color: C.text, marginTop: 24, marginBottom: 10 },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { flexBasis: "47%", flexGrow: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14 },
  statLabel: { fontFamily: F.semibold, fontSize: 10, color: C.faint, textTransform: "uppercase", letterSpacing: 0.6 },
  statValue: { fontFamily: F.mono, fontSize: 20, color: C.text, marginTop: 4 },
  finePrint: { fontFamily: F.regular, fontSize: 12, color: C.faint, marginTop: 8 },
  logout: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", height: 48, marginTop: 20, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 10 },
  logoutText: { fontFamily: F.semibold, fontSize: 14, color: C.muted },
  tabBar: {
    position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row",
    backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line,
    paddingTop: 8, paddingBottom: 20,
  },
  tabItem: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", gap: 3 },
  tabItemText: { fontFamily: F.semibold, fontSize: 11, color: C.faint },
});
