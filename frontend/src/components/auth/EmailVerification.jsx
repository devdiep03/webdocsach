import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircleIcon, XCircleIcon, ArrowPathIcon, EnvelopeIcon } from '@heroicons/react/24/outline';

const EmailVerification = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('verifying'); // verifying, success, error, expired
    const [message, setMessage] = useState('');
    const [user, setUser] = useState(null);
    const [resendEmail, setResendEmail] = useState('');
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMessage, setResendMessage] = useState('');

    const token = searchParams.get('token');

    useEffect(() => {
        if (token) {
            verifyEmail(token);
        } else {
            setStatus('error');
            setMessage('Invalid verification link');
        }
    }, [token]);

    const verifyEmail = async (verificationToken) => {
        try {
            // Try GET method first (as per API design)
            let response = await fetch(`http://localhost/webdocsach/backend/api/auth/verify-email.php?token=${verificationToken}`, {
                method: 'GET',
            });

            // If GET fails, try POST as fallback
            if (!response.ok) {
                response = await fetch('http://localhost/webdocsach/backend/api/auth/verify-email.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ token: verificationToken })
                });
            }

            const data = await response.json();

            if (data.success) {
                setStatus('success');
                setMessage(data.message);
                setUser(data.user);
                
                // Auto redirect to login after 3 seconds
                setTimeout(() => {
                    navigate('/login', { state: { message: 'Email verified successfully! Please login.' } });
                }, 3000);
            } else {
                // Better error categorization based on API response
                if (data.suggest_login) {
                    // Token already used, email likely verified
                    setStatus('success');
                    setMessage(data.message + (data.user_hint ? ` (Username: ${data.user_hint})` : ''));
                    setTimeout(() => {
                        navigate('/login', { state: { message: 'Your email may already be verified. Please try logging in.' } });
                    }, 3000);
                } else if (data.message.includes('expired') || data.message.includes('Invalid or expired') || data.suggest_resend) {
                    setStatus('expired');
                    setMessage(data.message);
                } else if (data.message.includes('already verified')) {
                    setStatus('success');
                    setMessage('Email is already verified! You can login now.');
                    setTimeout(() => {
                        navigate('/login', { state: { message: 'Your email is already verified. Please login.' } });
                    }, 2000);
                } else {
                    setStatus('error');
                    setMessage(data.message);
                }
            }
        } catch (error) {
            console.error('Verification error:', error);
            setStatus('error');
            setMessage('Network error. Please try again or contact support.');
        }
    };

    const handleResendVerification = async (e) => {
        e.preventDefault();
        if (!resendEmail) {
            setResendMessage('Please enter your email address');
            return;
        }

        setResendLoading(true);
        setResendMessage('');

        try {
            const response = await fetch('http://localhost/webdocsach/backend/api/auth/resend-verification.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email: resendEmail })
            });

            const data = await response.json();

            if (data.success) {
                setResendMessage('Verification email sent successfully! Please check your inbox.');
            } else {
                setResendMessage(data.message);
            }
        } catch (error) {
            setResendMessage('Network error. Please try again.');
        } finally {
            setResendLoading(false);
        }
    };

    const getStatusIcon = () => {
        switch (status) {
            case 'verifying':
                return <ArrowPathIcon className="w-16 h-16 text-blue-500 animate-spin" />;
            case 'success':
                return <CheckCircleIcon className="w-16 h-16 text-green-500" />;
            case 'error':
            case 'expired':
                return <XCircleIcon className="w-16 h-16 text-red-500" />;
            default:
                return <ArrowPathIcon className="w-16 h-16 text-gray-500" />;
        }
    };

    const getStatusColor = () => {
        switch (status) {
            case 'verifying':
                return 'border-blue-200 bg-blue-50';
            case 'success':
                return 'border-green-200 bg-green-50';
            case 'error':
            case 'expired':
                return 'border-red-200 bg-red-50';
            default:
                return 'border-gray-200 bg-gray-50';
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8">
                <div className="text-center">
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                        📧 Email Verification
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        BookMind AI
                    </p>
                </div>

                <div className={`border-2 rounded-lg p-8 ${getStatusColor()}`}>
                    <div className="text-center">
                        {getStatusIcon()}
                        <h3 className="mt-4 text-lg font-medium text-gray-900">
                            {status === 'verifying' && 'Verifying your email...'}
                            {status === 'success' && 'Email Verified Successfully!'}
                            {status === 'error' && 'Verification Failed'}
                            {status === 'expired' && 'Verification Link Expired'}
                        </h3>
                        <p className="mt-2 text-sm text-gray-600">
                            {message}
                        </p>

                        {status === 'expired' && (
                            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                <p className="text-sm text-yellow-800">
                                    <strong>Possible reasons:</strong>
                                </p>
                                <ul className="text-xs text-yellow-700 mt-1 list-disc list-inside">
                                    <li>Link was already used successfully</li>
                                    <li>Token expired (24 hours limit)</li>
                                    <li>Account was verified through another method</li>
                                </ul>
                            </div>
                        )}

                        {user && status === 'success' && (
                            <div className="mt-4 p-4 bg-white rounded-lg">
                                <p className="text-sm text-gray-700">
                                    Welcome, <strong>{user.full_name || user.username}</strong>!
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    You will be redirected to login page in 3 seconds...
                                </p>
                            </div>
                        )}

                        {status === 'success' && (
                            <button
                                onClick={() => navigate('/login')}
                                className="mt-4 w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Go to Login
                            </button>
                        )}
                    </div>
                </div>

                {(status === 'expired' || status === 'error') && (
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                            <EnvelopeIcon className="w-5 h-5 mr-2" />
                            Resend Verification Email
                        </h4>
                        <form onSubmit={handleResendVerification}>
                            <div className="mb-4">
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    id="email"
                                    value={resendEmail}
                                    onChange={(e) => setResendEmail(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Enter your email address"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={resendLoading}
                                className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {resendLoading ? (
                                    <div className="flex items-center justify-center">
                                        <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                                        Sending...
                                    </div>
                                ) : (
                                    'Resend Verification Email'
                                )}
                            </button>
                        </form>
                        {resendMessage && (
                            <p className={`mt-2 text-sm ${resendMessage.includes('successfully') ? 'text-green-600' : 'text-red-600'}`}>
                                {resendMessage}
                            </p>
                        )}
                    </div>
                )}

                <div className="text-center">
                    <button
                        onClick={() => navigate('/')}
                        className="text-sm text-blue-600 hover:text-blue-800 underline"
                    >
                        ← Back to Home
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EmailVerification;