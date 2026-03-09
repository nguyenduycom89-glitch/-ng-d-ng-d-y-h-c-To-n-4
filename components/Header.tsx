import React from 'react';
import { AppMode } from '../App';

interface HeaderProps {
  onShowSaved: () => void;
  appMode: AppMode;
  onLogout: () => void;
  studentName: string | null;
  score: number;
  onManageAssignments: () => void;
}

const Header: React.FC<HeaderProps> = ({ onShowSaved, appMode, onLogout, studentName, score, onManageAssignments }) => {
  const isStudentMode = appMode === 'student';

  return (
    <header className="bg-gradient-to-r from-blue-600 to-green-500 text-white shadow-lg sticky top-0 z-20">
      <div className="container mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            ỨNG DỤNG DẠY VÀ HỌC TOÁN LỚP 4
          </h1>
          <p className="text-lg font-semibold">(Minh họa, Lời thoại & Tương tác)</p>
        </div>
        
        <div className="flex items-center flex-wrap justify-center gap-4">
          {isStudentMode && studentName && (
             <div className="flex items-center gap-4">
                <span className="font-semibold text-lg">Chào {studentName}!</span>
                <div className="flex items-center gap-2 bg-yellow-400 text-yellow-900 font-bold px-3 py-1.5 rounded-full shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span>{score}</span>
                </div>
            </div>
          )}

          {!isStudentMode ? (
            <div className="flex items-center gap-2">
              <button 
                onClick={onManageAssignments}
                className="bg-white/20 hover:bg-white/30 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-md backdrop-blur-sm flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM5 11a1 1 0 100 2h4a1 1 0 100-2H5z" />
                </svg>
                Quản lý Bài tập
              </button>
              <button 
                onClick={onShowSaved}
                className="bg-white/20 hover:bg-white/30 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-md backdrop-blur-sm flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
                Xem đã lưu
              </button>
            </div>
          ) : null}

          <button
            onClick={onLogout}
            className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-md backdrop-blur-sm flex items-center gap-2"
            title="Đăng xuất"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;