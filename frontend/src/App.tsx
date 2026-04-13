import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { authManager } from "@/lib/auth-store";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import VerifyPage from "./pages/VerifyPage";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherExamPage from "./pages/TeacherExamPage";
import StudentDashboard from "./pages/StudentDashboard";
import ExamPage from "./pages/ExamPage";

const queryClient = new QueryClient();

function AppShell() {
  useEffect(() => {
    authManager.hydrate();
  }, []);

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/exam/:examId" element={<TeacherExamPage />} />
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/exam/:examId" element={<ExamPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppShell />
  </QueryClientProvider>
);

export default App;
