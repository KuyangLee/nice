import React from 'react';
import { Outlet } from 'react-router-dom';
// FIX: Changed path to match your image (lowercase 'n', no subfolder)
import Navbar from './components/navbar';
import './AppLayout.css';

function AppLayout() {
  return (
    <div className="user-homepage-purple">
      <Navbar />
      <Outlet />
    </div>
  );
}

export default AppLayout;