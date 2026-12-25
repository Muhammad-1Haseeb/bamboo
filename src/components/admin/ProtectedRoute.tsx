import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isStaff, isLoading, signOut } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-[#7A6455]">
        <Loader2 className="w-8 h-8 animate-spin text-[#6B4A32] mb-3" />
        <p className="text-xs font-medium font-body">Verifying staff credentials...</p>
      </div>
    );
  }

  // Scenario 1: Unauthenticated visitor -> redirect to admin login
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Scenario 2: Authenticated user but not staff/owner (e.g. regular customer) -> Access Denied
  if (!isStaff) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-[#3B2A1E]">
        <div className="max-w-md w-full bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-8 text-center space-y-5 animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-[#F9EBE6] text-[#C2674A] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-heading font-semibold text-[#3B2A1E]">
              Access Restricted
            </h2>
            <p className="text-xs text-[#7A6455] leading-relaxed font-body">
              This portal is reserved strictly for Bamboo Bites restaurant owners, captains, and kitchen staff. Your current account does not have administrative privileges.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              onClick={() => signOut()}
              className="w-full py-2.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium flex items-center justify-center gap-2 shadow-warm transition min-h-[42px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign In with Staff Account</span>
            </button>
            <Link
              to="/"
              className="w-full py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium flex items-center justify-center gap-2 transition min-h-[42px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Dining Menu</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Scenario 3: Authenticated owner or staff -> access granted
  return <>{children}</>;
};
