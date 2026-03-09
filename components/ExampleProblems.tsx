import React from 'react';

interface ExampleProblemsProps {
  examples: string[];
  onSelect: (problem: string) => void;
  isLoading: boolean;
  onGenerateNew: () => void;
  isGeneratingNew: boolean;
}

const ExampleProblems: React.FC<ExampleProblemsProps> = ({ examples, onSelect, isLoading, onGenerateNew, isGeneratingNew }) => {
  return (
    <div className="space-y-4 border-t pt-6 mt-6">
      <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 mb-4">
        <h3 className="text-xl font-semibold text-gray-700">
          Chưa có đề bài? Hãy thử với các ví dụ sau:
        </h3>
        <button
            onClick={onGenerateNew}
            disabled={isLoading || isGeneratingNew}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 font-semibold rounded-full shadow-sm hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            aria-label="Tạo các bài toán ví dụ mới bằng AI"
        >
            {isGeneratingNew ? (
                <>
                    <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Đang tạo...</span>
                </>
            ) : (
                <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM14 11a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1h-1a1 1 0 110-2h1v-1a1 1 0 011-1z" />
                    </svg>
                    <span>Tạo ví dụ mới</span>
                </>
            )}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {isGeneratingNew ? (
          <>
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="p-3 bg-slate-200 rounded-lg shadow-sm animate-pulse">
                <div className="h-3.5 bg-slate-300 rounded w-3/4 mb-2"></div>
                <div className="h-3.5 bg-slate-300 rounded w-full"></div>
                <div className="h-3.5 bg-slate-300 rounded w-5/6 mt-2"></div>
              </div>
            ))}
          </>
        ) : (
          examples.map((example, index) => (
            <button
              key={index}
              onClick={() => onSelect(example)}
              disabled={isLoading}
              className="text-left p-3 bg-slate-100 hover:bg-blue-100 hover:border-blue-400 border border-slate-200 rounded-lg shadow-sm transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`Chọn ví dụ: ${example}`}
            >
              <p className="text-sm text-gray-800">{example}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default ExampleProblems;