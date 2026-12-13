import { AppLoader } from "@/components/common/AppLoader";
import { AppHeader } from "@/components/header/AppHeader";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";
import { ApiKeySetupReminder } from "@/features/settings/components/ApiKeySetupReminder";
import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedLayout = () => {
  const { isAuthenticated, isLoading } = useCurrentUser();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (isLoading) {
    return <AppLoader label="Loading your workspace..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="fixed inset-0 flex overflow-hidden">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((data) => !data)}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppHeader />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-4 sm:px-12 sm:py-10">
          <Outlet />
        </main>
      </div>
      <ApiKeySetupReminder />
    </div>
  );
};

export default ProtectedLayout;
