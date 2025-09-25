import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import SplashScreen from "./pages/SplashScreen";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminHomepage from "./pages/AdminHomepage";
import UserHomepage from "./pages/UserHomepage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SplashScreen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admin-home" element={<AdminHomepage />} />
        <Route path="/user-home" element={<UserHomepage />} />
      </Routes>
    </Router>
  );
}

export default App;
