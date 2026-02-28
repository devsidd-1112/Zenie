import React from 'react';
import { Outlet, useLocation } from 'react-router';
import { BottomNav } from './components/zenie/BottomNav';

export function Root() {
  const location = useLocation();
  
  // Don't show bottom nav on welcome, component library, or all screens pages
  const showBottomNav = location.pathname !== '/' && 
                        location.pathname !== '/components' && 
                        location.pathname !== '/screens';

  return (
    <div className="min-h-screen">
      <Outlet />
      {showBottomNav && <BottomNav />}
    </div>
  );
}