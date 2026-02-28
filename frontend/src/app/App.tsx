import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { initializeApp } from '../lib/init/appInitialization';

export default function App() {
  const [initError, setInitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize the app on mount
    initializeApp()
      .then(() => {
        console.log('App initialized successfully');
        setIsLoading(false);
      })
      .catch(error => {
        console.error('Failed to initialize app:', error);
        setInitError(error.message || 'Failed to initialize app');
        setIsLoading(false);
      });
  }, []);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF9E6] via-[#F5F0FF] to-[#ECFDF5] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Initializing Zenie...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (initError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF9E6] via-[#F5F0FF] to-[#ECFDF5] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white/60 backdrop-blur-sm rounded-[24px] p-6 text-center space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-800">Initialization Error</h2>
          <p className="text-sm text-gray-600">{initError}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-purple-600 text-white rounded-full text-sm hover:bg-purple-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}
