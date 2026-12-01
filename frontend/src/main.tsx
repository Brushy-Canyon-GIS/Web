import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App';
import About from './components/About';
import SignUpForm from './components/SignUpForm';
import SignInForm from './components/SignInForm';
import { AdminUsersPanel } from './components/admin/AdminUsersPanel';
import { AuthProvider } from './contexts/AuthContext';
import SplashPage from './components/SplashPage';
import { OUTCROP_ANALOG_PATH } from './constants/routes';

const router = createBrowserRouter([
  // New splash page. The existing (Brushy Canyon) map page moved from '/' to OUTCROP_ANALOG_PATH.
  // Trailing '/*' so App's nested <Routes> keep working under that path.
  { path: '/', element: <SplashPage /> },
  { path: `${OUTCROP_ANALOG_PATH}/*`, element: <App /> },
  { path: '/About', element: <About />},
  { path: '/signin', element: <SignInForm /> },
  { path: '/signup', element: <SignUpForm /> },
  { path: '/admins', element: <AdminUsersPanel /> },
]);

console.log('MAIN MOUNTING')
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
