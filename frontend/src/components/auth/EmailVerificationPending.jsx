import React, { useState, useEffect } from 'react';
import { EnvelopeIcon, ArrowPathIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { useNavigate, useLocation } from 'react-router-dom';

const EmailVerificationPending = () => {
    const [resendLoading, setResendLoading] = useState(false);
    const [resendMessage, setResendMessage] = useState('');
    const [resendSuccess, setResendSuccess] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    
    // Get email from location state or URL params
    const email = location.state?.email || new URLSearchParams(location.search).get('email');
    const message = location.state?.message || 'Please check your email for verification link.';

    const handleResendEmail = async () => {
        setResendLoading(true);
        setResendMessage('');
        setResendSuccess(false);

        try {
            const response = await fetch('http://localhost/webdocsach/backend/api/auth/resend-verification.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (data.success) {
                setResendMessage('Verification email sent successfully!');
                setResendSuccess(true);
            } else {
                setResendMessage(data.message);
                setResendSuccess(false);
            }
        } catch (error) {
            setResendMessage('Network error. Please try again.');
            setResendSuccess(false);
        } finally {
            setResendLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8">
                <div className="text-center">
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                        📧 Kiểm tra email của bạn
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        BookMind AI
                    </p>
                </div>

                <div className="bg-white p-8 rounded-lg shadow-md border border-blue-200">
                    <div className="text-center">
                        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                            <EnvelopeIcon className="w-8 h-8 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                            Email xác thực đã được gửi
                        </h3>
                        <p className="text-sm text-gray-600 mb-4">
                            {message}
                        </p>
                        <p className="text-sm font-medium text-blue-600 bg-blue-50 px-4 py-2 rounded-lg mb-6">
                            {email || 'địa chỉ email của bạn'}
                        </p>
                        <p className="text-sm text-gray-600 mb-6">
                            Vui lòng kiểm tra email và nhấp vào liên kết xác thực để kích hoạt tài khoản của bạn.
                        </p>

                        <div className="space-y-4">
                            <button
                                onClick={handleResendEmail}
                                disabled={resendLoading || resendSuccess}
                                className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {resendLoading ? (
                                    <div className="flex items-center justify-center">
                                        <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                                        Đang gửi...
                                    </div>
                                ) : resendSuccess ? (
                                    <div className="flex items-center justify-center">
                                        <CheckCircleIcon className="w-4 h-4 mr-2" />
                                        Đã gửi email!
                                    </div>
                                ) : (
                                    'Gửi lại email xác thực'
                                )}
                            </button>

                            {resendMessage && (
                                <p className={`text-sm ${resendSuccess ? 'text-green-600' : 'text-red-600'}`}>
                                    {resendMessage}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="text-center space-y-2">
                    <button
                        onClick={() => navigate('/login')}
                        className="text-sm text-blue-600 hover:text-blue-800 underline block w-full"
                    >
                        Đã xác thực? Đăng nhập ngay
                    </button>
                    <button
                        onClick={() => navigate('/')}
                        className="text-sm text-gray-600 hover:text-gray-800 underline"
                    >
                        ← Quay về trang chủ
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EmailVerificationPending;