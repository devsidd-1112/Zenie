import React, { useState } from 'react';
import { Link } from 'react-router';
import { ZenieLogo } from '../components/zenie/ZenieLogo';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { sendPasswordResetEmail } from '../../lib/auth/authService';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    // Validation
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email');
      return;
    }

    setIsLoading(true);

    try {
      await sendPasswordResetEmail(email.trim());
      setSuccess(true);
    } catch (err: any) {
      console.error('Password reset error:', err);

      let errorMessage = 'Failed to send reset email. Please try again.';

      if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF9E6] via-[#F5F0FF] to-[#ECFDF5] flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <ZenieLogo size="lg" withGlow className="!w-20 !h-20" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Reset Password</h1>
          <p className="text-gray-600">
            {success 
              ? 'Check your email for reset instructions'
              : 'Enter your email to receive a password reset link'
            }
          </p>
        </div>

        {/* Reset Form */}
        <div className="bg-white/60 backdrop-blur-sm rounded-[24px] p-6 space-y-6">
          {success ? (
            <>
              {/* Success Message */}
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-[16px] text-sm">
                <p className="font-medium mb-1">Email sent successfully!</p>
                <p>Check your inbox for password reset instructions. The link will expire in 1 hour.</p>
              </div>

              {/* Back to Login */}
              <Link to="/login">
                <ZenieButton
                  variant="filled"
                  color="purple"
                  className="w-full"
                >
                  Back to Sign In
                </ZenieButton>
              </Link>

              {/* Resend Link */}
              <div className="text-center text-sm text-gray-600">
                Didn't receive the email?{' '}
                <button
                  onClick={() => setSuccess(false)}
                  className="text-purple-600 hover:text-purple-700 font-medium"
                >
                  Try again
                </button>
              </div>
            </>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Error Message */}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-[16px] text-sm">
                    {error}
                  </div>
                )}

                {/* Email Input */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-4 py-3 rounded-[16px] border border-gray-200 focus:border-purple-400 focus:ring-2 focus:ring-purple-100 outline-none transition-all"
                    disabled={isLoading}
                    autoComplete="email"
                    autoFocus
                  />
                </div>

                {/* Submit Button */}
                <ZenieButton
                  type="submit"
                  variant="filled"
                  color="purple"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? 'Sending...' : 'Send Reset Link'}
                </ZenieButton>
              </form>

              {/* Back to Login Link */}
              <div className="text-center text-sm text-gray-600">
                Remember your password?{' '}
                <Link to="/login" className="text-purple-600 hover:text-purple-700 font-medium">
                  Sign in
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Help Text */}
        {!success && (
          <div className="text-center mt-6 text-xs text-gray-500">
            <p>If you don't receive an email within a few minutes,</p>
            <p>check your spam folder or try again.</p>
          </div>
        )}
      </div>
    </div>
  );
}
