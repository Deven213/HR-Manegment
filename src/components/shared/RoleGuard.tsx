import { useAuth, type UserRole } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  fallback?: string;
}

export default function RoleGuard({ allowedRoles, children, fallback = "/dashboard" }: RoleGuardProps) {
  const { user } = useAuth();
  
  if (!user) return null;
  
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={fallback} replace />;
  }
  
  return <>{children}</>;
}
