import React from 'react';
import { Home, Target, MessageCircle, CheckSquare, User } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function BottomNav() {
  const location = useLocation();

  const navItems = [
    { path: '/home', icon: Home, label: 'Home' },
    { path: '/focus', icon: Target, label: 'Focus' },
    { path: '/assistant', icon: MessageCircle, label: 'Zenie' },
    { path: '/tasks', icon: CheckSquare, label: 'Tasks' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 pb-safe z-50">
      <div className="max-w-md mx-auto flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center flex-1 h-full transition-colors"
            >
              <Icon 
                size={24} 
                className={`transition-colors ${
                  isActive ? 'text-[#A58CFF]' : 'text-gray-400'
                }`}
              />
              <span className={`text-xs mt-1 ${
                isActive ? 'text-[#A58CFF] font-medium' : 'text-gray-500'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}