import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// Public Pages
import SplashScreen from "./pages/SplashScreen";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Admin Pages
import AdminHomepage from "./pages/admin/AdminHomepage";
import ProductsPage from "./pages/admin/ProductsPage";

// User Layout & Pages
import AppLayout from "./AppLayout";
import LandingPage from "./pages/user/LandingPage";
import Dashboard from "./pages/user/Dashboard";
import UserProductsView from './pages/user/UserProductsView';
import ComparePage from "./pages/user/ComparePage";
import UploadPage from './pages/user/UploadPage';
import AnalysisHistory from './pages/user/AnalysisHistory';

// FIXED: Changed from './components/CompareResultsPage' to './pages/user/CompareResultsPage'
import CompareResultsPage from './pages/user/CompareResultsPage';
import ProductDetails from './pages/user/ProductDetails'; 

function App() {
  return (
    <Router>
      <Routes>
        {/* --- Public Routes --- */}
        <Route path="/" element={<SplashScreen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* --- Admin Routes --- */}
        <Route path="/admin-home" element={<AdminHomepage />} />
        <Route path="/products" element={<ProductsPage />} />

        {/* --- Authenticated User Routes --- */}
        <Route path="/app" element={<AppLayout />}>
          {/* Default to home when they login */}
          <Route index element={<Navigate replace to="home" />} />
          
          <Route path="home" element={<LandingPage />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="browse-products" element={<UserProductsView />} />
          <Route path="compare" element={<ComparePage/>} />
          <Route path="upload-data" element={<UploadPage />} />
          <Route path="analysis-history" element={<AnalysisHistory />} />
          
          {/* FIXED: Changed path from "/compare-results" to "compare-results" (removed leading slash) */}
          <Route path="compare-results" element={<CompareResultsPage />} />
          <Route path="product/:productId" element={<ProductDetails />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;