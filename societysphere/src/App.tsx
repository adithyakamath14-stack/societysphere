import { MotionConfig } from "motion/react";
import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastProvider } from "@/components/ui/Toast";
import { RequireRole } from "@/components/auth/RequireRole";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";

// The dashboards are loaded only when someone opens them, so the landing page stays light.
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const Overview = lazy(() => import("@/pages/admin/Overview"));
const Visitors = lazy(() => import("@/pages/admin/Visitors"));
const Complaints = lazy(() => import("@/pages/admin/Complaints"));
const Parking = lazy(() => import("@/pages/admin/Parking"));
const Residents = lazy(() => import("@/pages/admin/Residents"));
const Staff = lazy(() => import("@/pages/admin/Staff"));
const Payments = lazy(() => import("@/pages/admin/Payments"));
const Reports = lazy(() => import("@/pages/admin/Reports"));
const Notices = lazy(() => import("@/pages/admin/Notices"));
const Polls = lazy(() => import("@/pages/admin/Polls"));
const Events = lazy(() => import("@/pages/admin/Events"));
const Bookings = lazy(() => import("@/pages/admin/Bookings"));
const Records = lazy(() => import("@/pages/admin/Records"));
const AEmergency = lazy(() => import("@/pages/admin/Emergency"));
const ADeliveries = lazy(() => import("@/pages/admin/Deliveries"));
const AHelpers = lazy(() => import("@/pages/admin/Helpers"));
const ResidentLayout = lazy(() => import("@/pages/resident/ResidentLayout"));
const RHome = lazy(() => import("@/pages/resident/Home"));
const RVisitors = lazy(() => import("@/pages/resident/Visitors"));
const RComplaints = lazy(() => import("@/pages/resident/Complaints"));
const RPayments = lazy(() => import("@/pages/resident/Payments"));
const RCommunity = lazy(() => import("@/pages/resident/Community"));
const RBookings = lazy(() => import("@/pages/resident/Bookings"));
const RVehicles = lazy(() => import("@/pages/resident/Vehicles"));
const REmergency = lazy(() => import("@/pages/resident/Emergency"));
const RDeliveries = lazy(() => import("@/pages/resident/Deliveries"));
const RHelpers = lazy(() => import("@/pages/resident/Helpers"));
const SecurityLayout = lazy(() => import("@/pages/security/SecurityLayout"));
const Gate = lazy(() => import("@/pages/security/Gate"));
const SLog = lazy(() => import("@/pages/security/Log"));
const SVehicles = lazy(() => import("@/pages/security/Vehicles"));
const SEmergency = lazy(() => import("@/pages/security/Emergency"));
const SDeliveries = lazy(() => import("@/pages/security/Deliveries"));
const SHelpers = lazy(() => import("@/pages/security/Helpers"));
const StaffLayout = lazy(() => import("@/pages/staff/StaffLayout"));
const Jobs = lazy(() => import("@/pages/staff/Jobs"));
const Routine = lazy(() => import("@/pages/staff/Routine"));
const Shift = lazy(() => import("@/pages/staff/Shift"));

function Loading() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-paper text-ink-soft">
      Loading...
    </div>
  );
}

/** Start each page at the top, except when the link points at a section (#roles). */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ScrollToTop />
        <ErrorBoundary key={pathname}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/resident" element={<RequireRole role="resident"><ResidentLayout /></RequireRole>}>
              <Route index element={<RHome />} />
              <Route path="visitors" element={<RVisitors />} />
              <Route path="complaints" element={<RComplaints />} />
              <Route path="payments" element={<RPayments />} />
              <Route path="community" element={<RCommunity />} />
              <Route path="bookings" element={<RBookings />} />
              <Route path="vehicles" element={<RVehicles />} />
              <Route path="emergency" element={<REmergency />} />
              <Route path="deliveries" element={<RDeliveries />} />
              <Route path="helpers" element={<RHelpers />} />
            </Route>
            <Route path="/security" element={<RequireRole role="security"><SecurityLayout /></RequireRole>}>
              <Route index element={<Gate />} />
              <Route path="log" element={<SLog />} />
              <Route path="vehicles" element={<SVehicles />} />
              <Route path="emergency" element={<SEmergency />} />
              <Route path="deliveries" element={<SDeliveries />} />
              <Route path="helpers" element={<SHelpers />} />
            </Route>
            <Route path="/staff" element={<RequireRole role="staff"><StaffLayout /></RequireRole>}>
              <Route index element={<Jobs />} />
              <Route path="routine" element={<Routine />} />
              <Route path="shift" element={<Shift />} />
            </Route>
            <Route path="/admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
              <Route index element={<Overview />} />
              <Route path="visitors" element={<Visitors />} />
              <Route path="complaints" element={<Complaints />} />
              <Route path="parking" element={<Parking />} />
              <Route path="residents" element={<Residents />} />
              <Route path="staff" element={<Staff />} />
              <Route path="payments" element={<Payments />} />
              <Route path="reports" element={<Reports />} />
              <Route path="notices" element={<Notices />} />
              <Route path="polls" element={<Polls />} />
              <Route path="events" element={<Events />} />
              <Route path="bookings" element={<Bookings />} />
              <Route path="records" element={<Records />} />
              <Route path="emergency" element={<AEmergency />} />
              <Route path="deliveries" element={<ADeliveries />} />
              <Route path="helpers" element={<AHelpers />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    </MotionConfig>
  );
}
