import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import RoleGuard from "@/components/shared/RoleGuard";
import AppLayout from "@/components/layout/AppLayout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import EmployeesPage from "@/pages/EmployeesPage";
import EmployeeFormPage from "@/pages/EmployeeFormPage";
import LeavePage from "@/pages/LeavePage";
import PayrollPage from "@/pages/PayrollPage";
import AssetsPage from "@/pages/AssetsPage";
import ProjectsPage from "@/pages/ProjectsPage";
import DocumentsPage from "@/pages/DocumentsPage";
import PerformancePage from "@/pages/PerformancePage";

import ReportsPage from "@/pages/ReportsPage";
import SettingsPage from "@/pages/SettingsPage";
import ChatPage from "@/pages/ChatPage";
import RulesPage from "@/pages/RulesPage";
import MyPortalPage from "@/pages/MyPortalPage";
import HelpdeskPage from "@/pages/HelpdeskPage";
import AttendancePage from "@/pages/AttendancePage";
import EventsPage from "@/pages/EventsPage";
import TimesheetPage from "@/pages/TimesheetPage";
import RecruitmentPage from "@/pages/RecruitmentPage";
import LMSPage from "@/pages/LMSPage";
import HolidaysPage from "@/pages/HolidaysPage";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingSpinner size="lg" />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingSpinner size="lg" />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/employees" element={<RoleGuard allowedRoles={["super_admin", "hr", "manager"]}><EmployeesPage /></RoleGuard>} />
                <Route path="/employees/new" element={<RoleGuard allowedRoles={["super_admin", "hr"]}><EmployeeFormPage /></RoleGuard>} />
                <Route path="/employees/:id/edit" element={<RoleGuard allowedRoles={["super_admin", "hr"]}><EmployeeFormPage /></RoleGuard>} />
                <Route path="/attendance" element={<AttendancePage />} />
                <Route path="/leave" element={<LeavePage />} />
                <Route path="/payroll" element={<RoleGuard allowedRoles={["super_admin", "hr"]}><PayrollPage /></RoleGuard>} />
                <Route path="/assets" element={<AssetsPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/performance" element={<PerformancePage />} />
                
                <Route path="/reports" element={<RoleGuard allowedRoles={["super_admin", "hr"]}><ReportsPage /></RoleGuard>} />
                <Route path="/settings" element={<RoleGuard allowedRoles={["super_admin"]}><SettingsPage /></RoleGuard>} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/rules" element={<RoleGuard allowedRoles={["super_admin", "hr"]}><RulesPage /></RoleGuard>} />
                <Route path="/my-portal" element={<MyPortalPage />} />
                <Route path="/helpdesk" element={<HelpdeskPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/timesheets" element={<TimesheetPage />} />
                <Route path="/recruitment" element={<RoleGuard allowedRoles={["super_admin", "hr", "manager"]}><RecruitmentPage /></RoleGuard>} />
                <Route path="/lms" element={<LMSPage />} />
                <Route path="/holidays" element={<HolidaysPage />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
