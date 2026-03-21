import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/store/auth-context";
import { Register } from "@/pages/Register";
import { Dashboard } from "@/pages/Dashboard";
import { BystanderPortal } from "@/pages/BystanderPortal";
import { Privacy } from "@/pages/Privacy";
import { Terms } from "@/pages/Terms";
import { CrashOverlay } from "@/components/CrashOverlay";
import { useKineticGuardian } from "@/hooks/useKineticGuardian";
import NotFound from "@/pages/not-found";
import { useEffect, useRef } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function ProtectedRouter() {
  const { userId } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (
      !userId &&
      location !== "/register" &&
      location !== "/privacy" &&
      location !== "/terms" &&
      !location.startsWith("/v/")
    ) {
      setLocation("/register");
    } else if (userId && location === "/register") {
      setLocation("/");
    }
  }, [userId, location, setLocation]);

  return (
    <Switch>
      <Route path="/register" component={Register} />
      <Route path="/v/:rokneId" component={BystanderPortal} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/" component={Dashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppInner() {
  const { userId, crashSecret, setCrashSecret } = useAuth();
  const { triggered, lastKnownPosition, resetTrigger } = useKineticGuardian(!!userId);
  const fetchedSecretRef = useRef(false);

  useEffect(() => {
    if (!userId || crashSecret || fetchedSecretRef.current) return;
    fetchedSecretRef.current = true;
    fetch(`/api/users/${userId}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.crashSecret) setCrashSecret(data.crashSecret);
      })
      .catch(() => {});
  }, [userId, crashSecret, setCrashSecret]);

  return (
    <>
      <WouterRouter base={BASE}>
        <ProtectedRouter />
      </WouterRouter>
      <Toaster />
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
          <AppInner />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
