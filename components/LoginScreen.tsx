import React, { useState, useEffect } from 'react';

interface LoginScreenProps {
    onLogin: (user: string, pass: string) => Promise<boolean>;
    studentList: string[];
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, studentList }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [role, setRole] = useState<'student' | 'teacher'>('student');
    const [isNewStudent, setIsNewStudent] = useState(false);

    useEffect(() => {
        if (role === 'student') {
            setIsNewStudent(studentList.length === 0);
        }
    }, [role, studentList.length]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (role === 'student' && !username.trim()) {
            setError('Vui lòng chọn hoặc nhập tên của em.');
            return;
        }
        setError('');
        setIsLoading(true);
        const success = await onLogin(username, password);
        if (!success) {
            setError('Tên hoặc mật khẩu không đúng.');
            setIsLoading(false);
        }
    };
    
    const handleRoleChange = (newRole: 'student' | 'teacher') => {
        setRole(newRole);
        setUsername('');
        setPassword('');
        setError('');
    };

    const usernamePlaceholder = role === 'student' ? 'Nhập họ và tên của em' : 'Nhập Gmail của bạn';

    return (
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-emerald-50 p-4">
            <div className="w-full max-w-md">
                <div className="flex rounded-t-2xl overflow-hidden shadow-md">
                    <button
                        type="button"
                        onClick={() => handleRoleChange('student')}
                        className={`flex-1 p-4 text-center font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 flex items-center justify-center gap-2 ${
                            role === 'student' ? 'bg-white text-blue-600 scale-105' : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                    >
                        <span role="img" aria-label="student">🎓</span>
                        Học sinh
                    </button>
                    <button
                        type="button"
                        onClick={() => handleRoleChange('teacher')}
                        className={`flex-1 p-4 text-center font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 flex items-center justify-center gap-2 ${
                            role === 'teacher' ? 'bg-white text-blue-600 scale-105' : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                    >
                         <span role="img" aria-label="teacher">👩‍🏫</span>
                        Giáo viên
                    </button>
                </div>

                <div className="p-8 space-y-6 bg-white rounded-b-2xl shadow-xl">
                    <div className="text-center">
                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-blue-700">
                            ỨNG DỤNG DẠY VÀ HỌC TOÁN LỚP 4
                        </h1>
                        <p className="mt-2 text-gray-600">Vui lòng đăng nhập để tiếp tục</p>
                    </div>

                    
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {role === 'student' && studentList.length > 0 && (
                             <div className="text-center">
                                {isNewStudent ? (
                                    <button type="button" onClick={() => { setIsNewStudent(false); setUsername(''); }} className="text-sm font-semibold text-blue-600 hover:underline">
                                        ← Quay lại chọn tên đã có
                                    </button>
                                ) : (
                                    <button type="button" onClick={() => { setIsNewStudent(true); setUsername(''); }} className="text-sm font-semibold text-blue-600 hover:underline">
                                        Em là học sinh mới?
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="rounded-md shadow-sm -space-y-px">
                            {(role === 'teacher' || isNewStudent || studentList.length === 0) ? (
                                <div>
                                    <label htmlFor="username" className="sr-only">{usernamePlaceholder}</label>
                                    <input
                                        id="username"
                                        name="username"
                                        type={role === 'teacher' ? 'email' : 'text'}
                                        autoComplete={role === 'teacher' ? 'email' : 'off'}
                                        required
                                        className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                        placeholder={usernamePlaceholder}
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                            ) : (
                                <div className="relative block w-full border border-gray-300 rounded-t-md p-3 focus-within:z-10 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
                                    <label className="block text-sm font-medium text-gray-500 mb-2">Chọn tên của em:</label>
                                    <div className="max-h-36 overflow-y-auto space-y-1 -m-1 p-1">
                                    {studentList.map((student) => (
                                        <button
                                            key={student}
                                            type="button"
                                            onClick={() => setUsername(student)}
                                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors text-sm font-semibold ${username === student ? 'bg-blue-600 text-white shadow' : 'bg-gray-100 hover:bg-blue-100 text-gray-800'}`}
                                        >
                                            {student}
                                        </button>
                                    ))}
                                    </div>
                                </div>
                            )}

                            <div>
                                <label htmlFor="password" className="sr-only">Mật khẩu</label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                    placeholder="Mật khẩu"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        {error && (
                            <p className="text-center text-sm text-red-600 font-semibold">{error}</p>
                        )}

                        {role === 'student' && (
                            <div className="text-sm text-center text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-200">
                                <p><span className="font-bold">Mật khẩu của tất cả học sinh là:</span> 12345</p>
                            </div>
                        )}
                        
                        {role === 'teacher' && (
                            <div className="text-sm text-center text-gray-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
                                <p><span className="font-bold">Mật khẩu mặc định của giáo viên là:</span> teacher@123</p>
                            </div>
                        )}

                        <div>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400"
                            >
                                {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;