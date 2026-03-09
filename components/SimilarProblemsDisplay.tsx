import React from 'react';

interface SimilarProblemsDisplayProps {
  problems: string[];
  isLoading: boolean;
  onSelect: (problem: string) => void;
}

const SimilarProblemsDisplay: React.FC<SimilarProblemsDisplayProps> = ({ problems, isLoading, onSelect }) => {
  return (
    <div className="mt-6 space-y-4">
      <h3 className="text-xl font-semibold text-center text-gray-800">
        Bài tập luyện tập thêm:
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="p-4 bg-slate-200 rounded-lg shadow-sm animate-pulse">
                <div className="h-4 bg-slate-300 rounded w-3/4 mb-3"></div>
                <div className="h-4 bg-slate-300 rounded w-full mb-2"></div>
                <div className="h-4 bg-slate-300 rounded w-5/6"></div>
              </div>
            ))}
          </>
        ) : (
          problems.map((problem, index) => (
            <button
              key={index}
              onClick={() => onSelect(problem)}
              className="text-left p-4 bg-white hover:bg-emerald-50 hover:border-emerald-400 border border-slate-200 rounded-lg shadow-sm transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label={`Chọn bài tập: ${problem}`}
            >
              <p className="text-sm text-gray-700 font-medium">{problem}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default SimilarProblemsDisplay;
