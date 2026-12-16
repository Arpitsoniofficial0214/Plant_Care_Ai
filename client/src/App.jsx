import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FlashProvider } from './context/FlashContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FlashMessages from './components/FlashMessages';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ResultPage from './pages/ResultPage';
import PlantsPage from './pages/PlantsPage';
import MyPlantsPage from './pages/MyPlantsPage';
import RemindersPage from './pages/RemindersPage';
import AiChatPage from './pages/AiChatPage';
import SoilSensePage from './pages/SoilSensePage';
import RemediesPage from './pages/RemediesPage';
import MspPricesPage from './pages/MspPricesPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <BrowserRouter>
      <FlashProvider>
        <AuthProvider>
          <div className="app-shell">
            <Navbar />
            <FlashMessages />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/result/:id" element={<ResultPage />} />
              <Route path="/plants" element={<PlantsPage />} />
              <Route path="/soilsense" element={<SoilSensePage />} />
              <Route path="/remedies" element={<RemediesPage />} />
              <Route path="/msp" element={<MspPricesPage />} />
              <Route
                path="/my-plants"
                element={
                  <ProtectedRoute>
                    <MyPlantsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reminders"
                element={
                  <ProtectedRoute>
                    <RemindersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ai-chat"
                element={
                  <ProtectedRoute>
                    <AiChatPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/register" element={<SignupPage />} />
            </Routes>
            <Footer />
          </div>
        </AuthProvider>
      </FlashProvider>
    </BrowserRouter>
  );
}
