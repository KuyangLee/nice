import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import SplashScreen from "./pages/SplashScreen";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminHomepage from "./pages/admin/AdminHomepage";
import UserHomepage from "./pages/user/UserHomepage";
import ProductsPage from "./pages/admin/ProductsPage"; 
import UserProductsView from './pages/user/UserProductsView';
import UploadPage from './pages/user/UploadPage';
import AnalysisHistory from './pages/user/AnalysisHistory';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SplashScreen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admin-home" element={<AdminHomepage />} />
        <Route path="/user-home" element={<UserHomepage />} />
        <Route path="/products" element={<ProductsPage />} /> 
        <Route path="/browse-products" element={<UserProductsView />} />
        <Route path="/upload-data" element={<UploadPage />} />
        <Route path="/analysis-history" element={<AnalysisHistory />} />
      </Routes>
    </Router>
  );
}

export default App;