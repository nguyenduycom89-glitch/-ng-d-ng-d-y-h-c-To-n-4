import React, { useState, useEffect } from 'react';

interface StudentLoginModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin: (name: string) => void;
    studentList: string[];
}

const StudentLoginModal: React.FC<StudentLoginModalProps> = ({ isOpen, onClose, onLogin, studentList }) => {
    const [name, setName] = useState('');
    const [isNewStudent, setIsNewStudent] = useState(false);
    
    useEffect(() => {
        // Reset state when modal opens/closes
        setName('');
        setIsNewStudent(studentList.length === 0);
    }, [isOpen, studentList.length]);

    if (!isOpen) {
        return null;
    }

    const handleLogin = () => {
        if(name.trim()) {
            onLogin(name);
        }
    };

    const handleSelectStudent = (studentName: string) => {
        setName(studentName);
        setIsNewStudent(false);
    }
    
    const handleNewStudentClick = () => {
        setName('');
        setIsNewStudent(true);
    }

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleLogin();
        }
    };

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 backdrop-blur-sm"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
        >
            <div
                className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 id="login-title" className="text-2xl font-bold text-center text-blue-700 mb-2">Chào mừng các em!</h2>
                <p className="text-center text-gray-600 mb-6">Em tên là gì?</p>
                
                <div className="space-y-4">
                    { !isNewStudent && studentList.length > 0 && (
                        <div className="space-y-2">
                             <p className="font-semibold text-sm text-gray-500">Chọn tên của em:</p>
                             <div className="max-h-32 overflow-y-auto pr-2">
                                {studentList.map((student, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handleSelectStudent(student)}
                                        className={`w-full text-left p-3 rounded-lg mb-2 transition-colors ${name === student ? 'bg-blue-500 text-white font-bold' : 'bg-gray-100 hover:bg-blue-100'}`}
                                    >
                                        {student}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    { (isNewStudent || studentList.length === 0) ? (
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Nhập tên của em vào đây..."
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500"
                            autoFocus
                        />
                    ) : (
                         <button onClick={handleNewStudentClick} className="w-full text-center text-sm text-blue-600 hover:underline">
                            Em là học sinh mới?
                        </button>
                    )}
                </div>

                <div className="mt-8">
                    <button
                        onClick={handleLogin}
                        disabled={!name.trim()}
                        className="w-full bg-green-500 text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
                    >
                        Bắt đầu học
                    </button>
                </div>

            </div>
        </div>
    );
};

export default StudentLoginModal;
