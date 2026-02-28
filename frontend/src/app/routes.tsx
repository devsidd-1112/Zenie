import { createBrowserRouter } from "react-router";
import { Root } from "./Root";
import { Welcome } from "./screens/Welcome";
import { Login } from "./screens/Login";
import { Signup } from "./screens/Signup";
import { ForgotPassword } from "./screens/ForgotPassword";
import { HomeDashboard } from "./screens/HomeDashboard";
import { FocusMode } from "./screens/FocusMode";
import { AIAssistant } from "./screens/AIAssistant";
import { TasksPlanner } from "./screens/TasksPlanner";
import { AttendancePage } from "./screens/AttendancePage";
import { UsageAnalytics } from "./screens/UsageAnalytics";
import { QuickNotes } from "./screens/QuickNotes";
import { ComponentLibrary } from "./screens/ComponentLibrary";
import { AllScreens } from "./screens/AllScreens";
import { ExamMode } from "./screens/ExamMode";
import { LazyMode } from "./screens/LazyMode";
import { ProfileSettings } from "./screens/ProfileSettings";
import { WeeklyPlanner } from "./screens/WeeklyPlanner";
import { CANEDemo } from "./screens/CANEDemo";
import { ProtectedRoute } from "./components/ProtectedRoute";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      // Public routes
      { index: true, Component: Welcome },
      { path: "login", Component: Login },
      { path: "signup", Component: Signup },
      { path: "forgot-password", Component: ForgotPassword },
      
      // Protected routes (require authentication)
      { 
        path: "home", 
        element: (
          <ProtectedRoute>
            <HomeDashboard />
          </ProtectedRoute>
        )
      },
      { 
        path: "focus", 
        element: (
          <ProtectedRoute>
            <FocusMode />
          </ProtectedRoute>
        )
      },
      { 
        path: "assistant", 
        element: (
          <ProtectedRoute>
            <AIAssistant />
          </ProtectedRoute>
        )
      },
      { 
        path: "tasks", 
        element: (
          <ProtectedRoute>
            <TasksPlanner />
          </ProtectedRoute>
        )
      },
      { 
        path: "attendance", 
        element: (
          <ProtectedRoute>
            <AttendancePage />
          </ProtectedRoute>
        )
      },
      { 
        path: "analytics", 
        element: (
          <ProtectedRoute>
            <UsageAnalytics />
          </ProtectedRoute>
        )
      },
      { 
        path: "notes", 
        element: (
          <ProtectedRoute>
            <QuickNotes />
          </ProtectedRoute>
        )
      },
      { 
        path: "exam-mode", 
        element: (
          <ProtectedRoute>
            <ExamMode />
          </ProtectedRoute>
        )
      },
      { 
        path: "lazy-mode", 
        element: (
          <ProtectedRoute>
            <LazyMode />
          </ProtectedRoute>
        )
      },
      { 
        path: "profile", 
        element: (
          <ProtectedRoute>
            <ProfileSettings />
          </ProtectedRoute>
        )
      },
      { 
        path: "planner", 
        element: (
          <ProtectedRoute>
            <WeeklyPlanner />
          </ProtectedRoute>
        )
      },
      { 
        path: "cane-demo", 
        element: (
          <ProtectedRoute>
            <CANEDemo />
          </ProtectedRoute>
        )
      },
      
      // Public demo routes
      { path: "components", Component: ComponentLibrary },
      { path: "screens", Component: AllScreens },
    ],
  },
]);