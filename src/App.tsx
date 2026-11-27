import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index";
import Vote from "./pages/Vote";
import Results from "./pages/Results";
import UploadPhotos from "./pages/UploadPhotos";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import PrintAccessCodes from "./pages/PrintAccessCodes";
import NotFound from "./pages/NotFound";
import Bases from "./pages/Bases";
import Suggestions from "./pages/Suggestions";
import Register from "./pages/Register";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/votar" element={<Vote />} />
          <Route path="/resultados" element={<Results />} />
          <Route path="/fotos" element={<UploadPhotos />} />
          <Route path="/bases" element={<Bases />} />
          <Route path="/inscripcion" element={<Register />} />
          <Route path="/sugerencias" element={<Suggestions />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/print-codes" element={<PrintAccessCodes />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
