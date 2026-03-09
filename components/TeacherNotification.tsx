import React, { useEffect, useState } from 'react';

interface TeacherNotificationProps {
  message: string | null;
  isVisible: boolean;
}

const TeacherNotification: React.FC<TeacherNotificationProps> = ({ message, isVisible }) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isVisible) {
      // Trigger fade in
      setShow(true);
      // Automatically hide after some time
      const timer = setTimeout(() => {
        setShow(false);
      }, 5500); // The message will be visible for 5.5s

      return () => clearTimeout(timer);
    } else {
      setShow(false);
    }
  }, [message, isVisible]); // Depend on message to reset the timer for new notifications


  return (
    <div
      className={`fixed bottom-5 left-5 z-[100] p-4 rounded-lg shadow-2xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white transition-all duration-500 ease-in-out transform ${show ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'} max-w-sm`}
      role="status"
      aria-live="polite"
      style={{ pointerEvents: show ? 'auto' : 'none' }}
    >
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <svg className="w-8 h-8 text-yellow-300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </div>
        <div className="ml-4">
          <p className="font-bold text-sm">Thông báo từ lớp học</p>
          <p className="text-sm">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default TeacherNotification;