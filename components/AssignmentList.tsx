import React, { useMemo } from 'react';
import { ProblemItem, StudentData } from '../App';

interface AssignmentListProps {
  assignments: ProblemItem[];
  studentData: StudentData;
  currentStudent: string;
  onSelectAssignment: (assignment: ProblemItem) => void;
  generatingId: string | null;
}

const AssignmentList: React.FC<AssignmentListProps> = ({ assignments, studentData, currentStudent, onSelectAssignment, generatingId }) => {
  
  const studentInfo = useMemo(() => (studentData ? studentData[currentStudent] : null), [studentData, currentStudent]);

  const completedProblemIds = useMemo(() => {
    if (studentInfo && Array.isArray(studentInfo.completedProblems)) {
        return new Set(studentInfo.completedProblems.filter(id => typeof id === 'string'));
    }
    return new Set<string>();
  }, [studentInfo]);


  if (!Array.isArray(assignments) || assignments.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500">
        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <h3 className="mt-2 text-xl font-semibold text-gray-800">Chưa có bài tập nào</h3>
        <p className="mt-1 text-base">Hãy nhờ giáo viên giao bài để em bắt đầu luyện tập nhé.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-center text-blue-700">Bảng Bài Tập của em</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {assignments.map((assignment) => {
          const isCompleted = completedProblemIds.has(assignment.id);
          const isGenerating = generatingId === assignment.id;

          return (
            <button
              key={assignment.id}
              onClick={() => onSelectAssignment(assignment)}
              disabled={isGenerating}
              className="relative text-left p-4 bg-white hover:bg-blue-50 hover:border-blue-400 border border-slate-200 rounded-lg shadow-sm transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-wait disabled:bg-slate-50"
            >
              {isGenerating ? (
                <div className="flex items-center justify-center gap-3 text-gray-500">
                  <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="font-semibold">Đang chuẩn bị bài...</span>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-700 font-medium pr-16">{String(assignment.problemText)}</p>
                  {isCompleted && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span>Đã hoàn thành</span>
                    </div>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AssignmentList;