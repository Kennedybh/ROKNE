import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/store/auth-context";
import { Register } from "@/pages/Register";
import { Dashboard } from "@/pages/Dashboard";
import { Settings } from "@/pages/Settings";
import { BystanderPortal } from "@/pages/BystanderPortal";
import { Privacy } from "@/pages/Privacy";
import { Terms } from "@/pages/Terms";
import { RegisterVehicle } from "@/pages/RegisterVehicle";
import { EmergencyContacts } from "@/pages/EmergencyContacts";
import { CrashOverlay } from "@/components/CrashOverlay";
import { BottomNav } from "@/components/BottomNav";
import { useKineticGuardian } from "@/hooks/useKineticGuardian";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/* Pages that are public (no auth redirect) */
const PUBLIC_PATHS = ["/register", "/privacy", "/terms"];

/* Inner shell — rendered inside WouterRouter so useLocation is correct */
function AppShell() {
  const { userId, crashSecret } = useAuth();
  const [location, setLocation] = useLocation();

  /* Guard: redirect unauthenticated users, bounce logged-in users off /register */
  useEffect(() => {
    const isPublic =
      PUBLIC_PATHS.includes(location) || location.startsWith("/v/");
    if (!userId && !isPublic) {
      setLocation("/register");
    } else if (userId && location === "/register") {
      setLocation("/");
    }
  }, [userId, location, setLocation]);

  /* Kinetic Guardian — active only when BOTH userId and crashSecret are present
     so that crash-alert dispatch is always authorised (no silent 401 risk).
     In normal flow both are set simultaneously on login/register. */
  const { triggered, lastKnownPosition, resetTrigger, triggerManually } =
    useKineticGuardian(!!userId && !!crashSecret);

  /* Show BottomNav on all authenticated, non-public pages */
  const showNav =
    !!userId &&
    !location.startsWith("/v/") &&
    location !== "/register" &&
    !PUBLIC_PATHS.includes(location);

  return (
    <>
      {/* Page routes */}
      <Switch>
        <Route path="/register" component={Register} />
        <Route path="/register-vehicle" component={RegisterVehicle} />
        <Route path="/emergency-contacts" component={EmergencyContacts} />
        <Route path="/settings" component={Settings} />
        <Route path="/v/:rokneId" component={BystanderPortal} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/terms" component={Terms} />
        <Route path="/" component={Dashboard} />
        <Route component={NotFound} />
      </Switch>

      {/* Bottom navigation — globally mounted, only visible when authenticated */}
      {showNav && <BottomNav onSOSPress={triggerManually} />}

      {/* CrashOverlay — globally mounted outside the Switch so it persists across routes */}
      <CrashOverlay
        triggered={triggered}
        userId={userId}
        crashSecret={crashSecret}
        lastKnownPosition={lastKnownPosition}
        onDismiss={resetTrigger}
      />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={BASE}>
            <AppShell />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
