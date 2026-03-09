import React, { useState, useRef, useEffect, useCallback } from 'react';
import { decodeBase64, decodeAudioData } from '../utils/audioUtils';
import SimilarProblemsDisplay from './SimilarProblemsDisplay';
import StudentPracticeView from './StudentPracticeView';
import { AppMode } from '../App';


interface ResultDisplayProps {
  imageSrc?: string;
  audioBase64?: string | null;
  problemText: string;
  problemId?: string;
  solutionGuidance?: string | null;
  onSave?: () => void;
  onShareLink?: () => void;
  onCopyProblem?: () => void;
  onGenerateSimilar?: () => void;
  isGeneratingSimilar?: boolean;
  similarProblems?: string[];
  onSelectSimilar?: (problem: string) => void;
  appMode: AppMode;
  studentName?: string | null;
  onSubmission?: (problemId: string, answer: string, isCorrect: boolean) => void;
  onAssign?: () => void;
  isAssigned?: boolean;
  onReturnToList?: () => void;
  onRegenerateImage?: () => void;
  isRegeneratingImage?: boolean;
}

const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

const ResultDisplay: React.FC<ResultDisplayProps> = ({ 
  imageSrc, 
  audioBase64, 
  problemText, 
  problemId,
  solutionGuidance, 
  onSave, 
  onShareLink,
  onCopyProblem,
  onGenerateSimilar,
  isGeneratingSimilar,
  similarProblems,
  onSelectSimilar,
  appMode,
  studentName,
  onSubmission,
  onAssign,
  isAssigned,
  onReturnToList,
  onRegenerateImage,
  isRegeneratingImage,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDecoding, setIsDecoding] = useState(true);
  const [isImageVisible, setIsImageVisible] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  useEffect(() => {
    if (imageSrc) {
      const timer = setTimeout(() => setIsImageVisible(true), 100);
      return () => clearTimeout(timer);
    }
  }, [imageSrc]);

  const stopPlayback = useCallback(() => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.onended = null;
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!audioBase64) {
      setIsDecoding(false);
      return;
    }

    let isCancelled = false;
    setIsDecoding(true);
    audioBufferRef.current = null;
    stopPlayback();

    const decode = async () => {
      try {
        const rawData = decodeBase64(audioBase64);
        const buffer = await decodeAudioData(rawData, audioContext);
        if (!isCancelled) {
          audioBufferRef.current = buffer;
        }
      } catch (error) {
        console.error("Failed to decode audio data:", error);
      } finally {
        if (!isCancelled) {
          setIsDecoding(false);
        }
      }
    };

    decode();

    return () => {
      isCancelled = true;
      stopPlayback();
    };
  }, [audioBase64, stopPlayback]);

  const togglePlayPause = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    if (!audioBufferRef.current || isDecoding) return;

    const source = audioContext.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.connect(audioContext.destination);

    source.onended = () => {
      setIsPlaying(false);
      sourceNodeRef.current = null;
    };

    source.start();
    sourceNodeRef.current = source;
    setIsPlaying(true);
  };

  const getButtonText = () => {
    if (isDecoding) return 'Đang tải...';
    return isPlaying ? 'Dừng Lời Thoại' : 'Phát Lời Thoại';
  }

  const renderMarkdown = (text: string) => {
    const html = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br />');
    return { __html: html };
  };


  return (
    <div className="space-y-6 border-t pt-8 mt-8">
      <h2 className="text-2xl font-bold text-center text-blue-700">
        {appMode === 'teacher' ? "Kết quả" : "Bài tập"}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">Hình ảnh minh họa:</h3>
            <div className="flex flex-col items-center space-y-4">
            {imageSrc ? (
              <div className="relative group w-full">
                <img
                    src={imageSrc}
                    alt="Hình ảnh minh họa cho bài toán"
                    className={`rounded-lg shadow-lg border-4 border-white w-full h-auto transition-all duration-500 ease-out ${isImageVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
                />
                {appMode === 'teacher' && onRegenerateImage && (
                  <button
                    onClick={onRegenerateImage}
                    disabled={isRegeneratingImage}
                    className="absolute bottom-4 right-4 bg-white/90 hover:bg-white text-blue-600 p-2 rounded-full shadow-lg transition-all transform hover:scale-110 disabled:opacity-50"
                    title="Tạo lại hình ảnh khác"
                  >
                    {isRegeneratingImage ? (
                      <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            ) : (
               <div className="w-full aspect-square bg-gray-200 rounded-lg flex items-center justify-center animate-pulse">
                <p className="text-gray-500">Đang tạo hình ảnh...</p>
              </div>
            )}
            </div>
        </div>

        <div className="space-y-4">
            <div className="bg-gray-100 rounded-lg p-4 shadow-inner">
                <h3 className="text-lg font-semibold mb-2 text-gray-800">Đề bài:</h3>
                <blockquote className="border-l-4 border-blue-500 pl-4 italic text-gray-600">
                {problemText}
                </blockquote>
            </div>

            {audioBase64 && (
                <div className="text-center">
                    <button
                    onClick={togglePlayPause}
                    disabled={isDecoding}
                    className="w-full inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-teal-500 hover:bg-teal-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-wait"
                    aria-label={isPlaying ? "Tạm dừng lời thoại" : "Phát lời thoại"}
                    >
                    {isPlaying ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1zm5 0a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                    )}
                    {getButtonText()}
                    </button>
                </div>
            )}
        </div>
      </div>


      <div className="space-y-4 border-t pt-6">
        { appMode === 'teacher' && onAssign ? (
        <>
            <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg text-center">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Giao bài cho học sinh</h3>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                        onClick={onAssign}
                        disabled={isAssigned}
                        className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-bold rounded-lg shadow-lg text-white bg-green-500 hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        {isAssigned ? (
                            <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Đã có trong danh sách giao
                            </>
                        ) : (
                            <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM5 11a1 1 0 100 2h4a1 1 0 100-2H5z" />
                            </svg>
                            Thêm vào danh sách giao
                            </>
                        )}
                    </button>
                    <button
                        onClick={onShareLink}
                        className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-bold rounded-lg shadow-lg text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all duration-300 ease-in-out transform hover:scale-105"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" /></svg>
                        Chia sẻ Link bài tập
                    </button>
                </div>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-4 text-center mt-6">Chức năng khác:</h3>
            <div className="flex flex-wrap justify-center items-center gap-4">
                <a
                    href={imageSrc}
                    download={`hinh-anh-minh-hoa.png`}
                    className={`inline-flex items-center justify-center w-full sm:w-auto px-5 py-2.5 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${!imageSrc ? 'opacity-50 cursor-not-allowed' : ''}`}
                    onClick={(e) => !imageSrc && e.preventDefault()}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                    Tải Hình ảnh
                </a>
                <button
                    onClick={onCopyProblem}
                    className="inline-flex items-center justify-center w-full sm:w-auto px-5 py-2.5 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" />
                        <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" />
                    </svg>
                    Sao chép Đề bài
                </button>
                <button
                    onClick={onSave}
                    disabled={!imageSrc || !audioBase64}
                    className="inline-flex items-center justify-center w-full sm:w-auto px-5 py-2.5 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" /></svg>
                    Lưu Kết Quả
                </button>
            </div>
            
            {solutionGuidance && (
            <div className="mt-6 text-center">
                <button
                onClick={() => setShowSolution(!showSolution)}
                className="inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                aria-expanded={showSolution}
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                {showSolution ? 'Ẩn Hướng Dẫn Giải' : 'Xem Hướng Dẫn Giải'}
                </button>
                
                {showSolution && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-left text-gray-700 prose max-w-none">
                    <div dangerouslySetInnerHTML={renderMarkdown(solutionGuidance)} />
                </div>
                )}
            </div>
            )}

            <div className="mt-6 pt-6 border-t border-dashed">
                <div className="text-center">
                    <button
                    onClick={onGenerateSimilar}
                    disabled={isGeneratingSimilar || (similarProblems && similarProblems.length > 0)}
                    className="inline-flex items-center justify-center px-5 py-2.5 border border-dashed border-gray-400 text-base font-medium rounded-lg shadow-sm text-gray-700 bg-gray-50 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
                    >
                    {isGeneratingSimilar ? 'Đang tạo...' : 'Tạo bài tập tương tự'}
                    </button>
                </div>

                {(isGeneratingSimilar || (similarProblems && similarProblems.length > 0)) && (
                <SimilarProblemsDisplay
                    problems={similarProblems!}
                    isLoading={isGeneratingSimilar!}
                    onSelect={onSelectSimilar!}
                />
                )}
            </div>
            {onReturnToList && (
              <div className="text-center mt-8 pt-6 border-t">
                <button 
                  onClick={onReturnToList}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-slate-200 text-slate-800 font-bold rounded-lg shadow-md hover:bg-slate-300 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-400"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                  </svg>
                  Quay lại trang chủ
                </button>
              </div>
            )}
        </>
        ) : (
          <>
            <StudentPracticeView 
                problemText={problemText} 
                studentName={studentName ?? 'em'}
                onSubmission={onSubmission!}
                problemId={problemId!}
            />
            {onReturnToList && (
               <div className="text-center mt-6">
                <button 
                  onClick={onReturnToList}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-200 text-slate-700 font-semibold rounded-lg shadow-sm hover:bg-slate-300 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                  </svg>
                  Quay lại danh sách bài tập
                </button>
               </div>
            )}
           </>
        )}
      </div>
    </div>
  );
};

export default ResultDisplay;