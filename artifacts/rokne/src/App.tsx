import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/store/auth-context";
import { Register } from "@/pages/Register";
import { Welcome } from "@/pages/Welcome";
import { Dashboard } from "@/pages/Dashboard";
import { Settings } from "@/pages/Settings";
import { BystanderPortal } from "@/pages/BystanderPortal";
import { Privacy } from "@/pages/Privacy";
import { Terms } from "@/pages/Terms";
import { RegisterVehicle } from "@/pages/RegisterVehicle";
import { RegisterMedical } from "@/pages/RegisterMedical";
import { EmergencyContacts } from "@/pages/EmergencyContacts";
import { ContactsSettings } from "@/pages/ContactsSettings";
import { Profile } from "@/pages/Profile";
import { SecureChat } from "@/pages/SecureChat";
import { Invite } from "@/pages/Invite";
import { Vehicles } from "@/pages/Vehicles";
import { OrderTag } from "@/pages/OrderTag";
import { Admin } from "@/pages/Admin";
import { Broadcast } from "@/pages/Broadcast";
import { Confidential } from "@/pages/Confidential";
import { CrashOverlay } from "@/components/CrashOverlay";
import { BottomNav } from "@/components/BottomNav";
import { QRScanner } from "@/components/QRScanner";
import { useKineticGuardian } from "@/hooks/useKineticGuardian";
import NotFound from "@/pages/not-found";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const PUBLIC_PATHS = ["/register", "/privacy", "/terms", "/invite", "/welcome"];

function LoadingScreen() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8FAFC",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          border: "2px solid rgba(79,70,229,0.15)",
          borderTopColor: "#4F46E5",
          animation: "spin 0.9s linear infinite",
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p
        style={{
          fontFamily: "Inter, sans-serif",
          fontSize: 12,
          letterSpacing: "0.14em",
          color: "#94A3B8",
          textTransform: "uppercase",
        }}
      >
        Loading
      </p>
    </div>
  );
}

function AppShell() {
  const { userId, crashSecret, isLoading, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    const isPublic =
      PUBLIC_PATHS.includes(location) || location.startsWith("/v/");
    if (!isAuthenticated && !isPublic) {
      setLocation("/register");
    } else if (isAuthenticated && location === "/register") {
      const seenWelcome = userId
        ? localStorage.getItem(`rokne_welcomed_${userId}`) === "true"
        : false;
      setLocation(seenWelcome ? "/" : "/welcome");
    }
  }, [isAuthenticated, isLoading, location, setLocation, userId]);

  const { triggered, lastKnownPosition, resetTrigger, triggerManually } =
    useKineticGuardian(!!userId && !!crashSecret);

  const showNav =
    !!userId &&
    !location.startsWith("/v/") &&
    !location.startsWith("/secure-chat/") &&
    location !== "/register" &&
    location !== "/welcome" &&
    location !== "/admin" &&
    !PUBLIC_PATHS.includes(location);

  const handleScan = (rokneId: string) => {
    setScannerOpen(false);
    setLocation(`/v/${rokneId}`);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <>
      <Switch>
        <Route path="/register" component={Register} />
        <Route path="/welcome" component={Welcome} />
        <Route path="/register-vehicle" component={RegisterVehicle} />
        <Route path="/register-medical" component={RegisterMedical} />
        <Route path="/emergency-contacts" component={EmergencyContacts} />
        <Route path="/vehicles" component={Vehicles} />
        <Route path="/invite" component={Invite} />
        <Route path="/profile" component={Profile} />
        <Route path="/settings" component={Settings} />
        <Route path="/settings/contacts" component={ContactsSettings} />
        <Route path="/settings/order-tag" component={OrderTag} />
        <Route path="/admin" component={Admin} />
        <Route path="/admin/broadcast" component={Broadcast} />
        <Route path="/admin/confidential" component={Confidential} />
        <Route path="/v/:rokneId" component={BystanderPortal} />
        <Route path="/secure-chat/:rokneId/:sessionId" component={SecureChat} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/terms" component={Terms} />
        <Route path="/" component={Dashboard} />
        <Route component={NotFound} />
      </Switch>

      {showNav && (
        <BottomNav
          onScanPress={() => setScannerOpen(true)}
          onSOSPress={triggerManually}
        />
      )}

      <AnimatePresence>
        {scannerOpen && (
          <QRScanner
            onScan={handleScan}
            onClose={() => setScannerOpen(false)}
          />
        )}
      </AnimatePresence>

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
