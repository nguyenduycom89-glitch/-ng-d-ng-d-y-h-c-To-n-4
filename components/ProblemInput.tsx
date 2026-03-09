
import React, { useRef } from 'react';

interface ProblemInputProps {
  problemText: string;
  setProblemText: (text: string) => void;
  onGenerate: () => void;
  isLoading: boolean;
  onReset: () => void;
  hasResult: boolean;
  onImageUpload: (base64: string) => void;
  isAnalyzingImage: boolean;
}

const ProblemInput: React.FC<ProblemInputProps> = ({ 
  problemText, 
  setProblemText, 
  onGenerate, 
  isLoading,
  onReset,
  hasResult,
  onImageUpload,
  isAnalyzingImage
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        onImageUpload(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
        <label htmlFor="problem-textarea" className="block text-xl font-semibold text-gray-700">
          Nội dung đề bài:
        </label>
        
        <div className="w-full sm:w-auto flex gap-2">
            <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || isAnalyzingImage}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 font-bold rounded-lg border-2 transition-all shadow-sm ${
                    isAnalyzingImage 
                    ? 'bg-amber-50 border-amber-300 text-amber-600 animate-pulse' 
                    : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100 hover:border-blue-300'
                }`}
            >
                {isAnalyzingImage ? (
                    <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Thầy đang "đọc" ảnh...</span>
                    </>
                ) : (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Chụp ảnh đề bài</span>
                    </>
                )}
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*"
                capture="environment"
            />
        </div>
      </div>

      <textarea
        id="problem-textarea"
        rows={6}
        className="w-full p-4 border-2 border-slate-200 rounded-xl shadow-inner focus:ring-4 focus:ring-blue-100 focus:border-blue-400 transition-all text-lg bg-slate-50/50"
        placeholder="Nhập đề bài tại đây hoặc nhấn nút chụp ảnh từ sách giáo khoa..."
        value={problemText}
        onChange={(e) => setProblemText(e.target.value)}
        disabled={isLoading || isAnalyzingImage}
      />
      
      <div className="flex flex-col sm:flex-row justify-center gap-4">
            {(problemText.length > 0 || hasResult) && (
                <button
                    onClick={onReset}
                    disabled={isLoading || isAnalyzingImage}
                    className="px-8 py-3 bg-white text-slate-600 font-bold rounded-xl border-2 border-slate-200 shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50"
                >
                    Xóa sạch
                </button>
            )}
            <button
                onClick={onGenerate}
                disabled={isLoading || isAnalyzingImage || !problemText.trim()}
                className="flex-grow sm:max-w-md flex justify-center items-center bg-gradient-to-r from-blue-600 to-blue-500 text-white font-black text-xl py-4 px-8 rounded-xl shadow-lg hover:from-blue-700 hover:to-blue-600 focus:ring-4 focus:ring-blue-200 disabled:from-slate-400 disabled:to-slate-300 disabled:shadow-none transition-all transform hover:scale-[1.02] active:scale-95"
            >
                {isLoading ? (
                    <div className="flex items-center gap-3">
                        <svg className="animate-spin h-6 w-6 text-white" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Đang xử lý...</span>
                    </div>
                ) : 'Bắt đầu tạo bài học'}
            </button>
      </div>
    </div>
  );
};

export default ProblemInput;
