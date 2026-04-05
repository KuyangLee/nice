import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// Public Pages

import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Admin Pages
import AdminHomepage from "./pages/admin/AdminHomepage";
import ProductsPage from "./pages/admin/ProductsPage";

// User Layout & Pages
import AppLayout from "./AppLayout";
import LandingPage from "./pages/user/LandingPage";
import Dashboard from "./pages/user/Dashboard";
import UserProductsView from "./pages/user/UserProductsView";
import ComparePage from "./pages/user/ComparePage";
import UploadPage from './pages/user/UploadPage';
import AnalysisHistory from './pages/user/AnalysisHistory';

// FIXED: Changed from './components/CompareResultsPage' to './pages/user/CompareResultsPage'
import CompareResultsPage from './pages/user/CompareResultsPage';
import ProductDetails from './pages/user/ProductDetails'; 
import UploadPage from "./pages/user/UploadPage";
import AnalysisHistory from "./pages/user/AnalysisHistory";
import AnalysisDetails from "./pages/user/AnalysisDetails";
import CompareResultsPage from "./pages/user/CompareResultsPage";
import ProductDetails from "./pages/user/ProductDetails";

function App() {
  return (
    <Router>
      <Routes>

        {/* --- Public Routes --- */}
 
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* --- Admin Routes --- */}
        <Route path="/admin-home" element={<AdminHomepage />} />
        <Route path="/products" element={<ProductsPage />} />

        {/* --- User Authenticated Routes (WITH AppLayout) --- */}
        <Route path="/app" element={<AppLayout />}>

          {/* default home */}
          <Route index element={<Navigate replace to="home" />} />

          <Route path="home" element={<LandingPage />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="browse-products" element={<UserProductsView />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="upload-data" element={<UploadPage />} />
          <Route path="analysis-history" element={<AnalysisHistory />} />

          {/* Compare Results */}
          <Route path="compare-results" element={<CompareResultsPage />} />

          {/* Product details */}
          <Route path="product/:productId" element={<ProductDetails />} />

          {/* FIXED: Analysis Details MUST be inside /app */}
          <Route path="analysis/:analysisId" element={<AnalysisDetails />} />

        </Route>

        {/* Catch all unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </Router>
  );
}

export default App;