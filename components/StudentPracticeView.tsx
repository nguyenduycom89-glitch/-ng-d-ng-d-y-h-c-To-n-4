import React, { useState, useCallback, useEffect } from 'react';
import { checkStudentAnswer, generateHints, Feedback } from '../services/geminiService';
import Confetti from './Confetti';

interface StudentPracticeViewProps {
    problemText: string;
    studentName: string;
    problemId: string;
    onSubmission: (problemId: string, answer: string, isCorrect: boolean) => void;
}

const StudentPracticeView: React.FC<StudentPracticeViewProps> = ({ problemText, studentName, problemId, onSubmission }) => {
    const [studentAnswer, setStudentAnswer] = useState('');
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [hints, setHints] = useState<string[]>([]);
    const [currentHintIndex, setCurrentHintIndex] = useState(-1);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingHints, setIsLoadingHints] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    // Reset state when the problem changes
    useEffect(() => {
        setStudentAnswer('');
        setFeedback(null);
        setHints([]);
        setCurrentHintIndex(-1);
        setShowConfetti(false);
        setIsSubmitted(false);
    }, [problemText]);

    const handleCheck = useCallback(async () => {
        if (!studentAnswer.trim()) return;

        setIsLoading(true);
        setFeedback(null);
        setShowConfetti(false);
        try {
            const result = await checkStudentAnswer(problemText, studentAnswer, studentName);
            setFeedback(result);
            if (result.isCorrect) {
                setShowConfetti(true);
            }
        } catch (error) {
            console.error(error);
            setFeedback({ isCorrect: false, feedbackText: "Đã có lỗi xảy ra khi kiểm tra, Thầy sẽ xem lại ngay!" });
        } finally {
            setIsLoading(false);
        }
    }, [problemText, studentAnswer, studentName]);

    const handleSubmit = useCallback(async () => {
        if (!studentAnswer.trim()) return;

        setIsLoading(true);
        setFeedback(null);
        setShowConfetti(false);
        try {
            const result = await checkStudentAnswer(problemText, studentAnswer, studentName);
            onSubmission(problemId, studentAnswer, result.isCorrect);
            setFeedback({ ...result, feedbackText: `Bài của em đã được nộp. ${result.feedbackText}` });
            setIsSubmitted(true);
            if (result.isCorrect) {
                setShowConfetti(true);
            }
        } catch (error) {
            console.error(error);
            setFeedback({ isCorrect: false, feedbackText: "Đã có lỗi khi nộp bài. Vui lòng thử lại." });
        } finally {
            setIsLoading(false);
        }
    }, [problemText, studentAnswer, studentName, onSubmission, problemId]);


    const handleGetHint = useCallback(async () => {
        if (hints.length > 0) {
            setCurrentHintIndex(prev => Math.min(prev + 1, hints.length - 1));
            return;
        }

        setIsLoadingHints(true);
        try {
            const generatedHints = await generateHints(problemText);
            setHints(generatedHints);
            if (generatedHints.length > 0) {
                setCurrentHintIndex(0);
            }
        } catch (error) {
            console.error(error);
            setHints(["Thầy đang gặp chút khó khăn để tạo gợi ý, con thử lại sau nhé!"]);
            setCurrentHintIndex(0);
        } finally {
            setIsLoadingHints(false);
        }

    }, [problemText, hints]);

    const getFeedbackUI = () => {
        if (!feedback) return null;
        const baseClasses = "mt-4 p-3 rounded-lg text-center font-semibold";
        if (feedback.isCorrect) {
            return <div className={`${baseClasses} bg-green-100 text-green-800 border border-green-300`}>{feedback.feedbackText}</div>;
        } else {
            return <div className={`${baseClasses} bg-amber-100 text-amber-800 border border-amber-300`}>{feedback.feedbackText}</div>;
        }
    }
    
    const getHintUI = () => {
        if (currentHintIndex < 0) return null;
        
        return (
             <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-gray-700 text-center">
                <p className="font-semibold mb-2 text-blue-800">Gợi ý của Thầy Duy:</p>
                <p className="italic">"{hints[currentHintIndex]}"</p>
             </div>
        )
    }


    return (
        <div className="bg-gradient-to-br from-sky-50 to-emerald-50 p-6 rounded-2xl shadow-inner relative overflow-hidden">
            {showConfetti && feedback?.isCorrect && <Confetti />}
            <h3 className="text-xl font-bold text-center text-sky-700 mb-4">
                Góc Luyện Tập của {studentName}
            </h3>
            
            <div className="space-y-4">
                <div>
                    <label htmlFor="student-answer-area" className="block text-md font-semibold text-gray-600 mb-2">
                        Nhập bài giải hoặc đáp số của em vào đây:
                    </label>
                    <textarea 
                        id="student-answer-area"
                        rows={5}
                        value={studentAnswer}
                        onChange={(e) => setStudentAnswer(e.target.value)}
                        placeholder="Ví dụ: Cửa hàng còn lại: 40 kg gạo."
                        className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-sky-500 transition-shadow text-base"
                        disabled={isLoading || isSubmitted}
                    />
                </div>

                {getFeedbackUI()}

                <div className="flex flex-col sm:flex-row gap-3">
                     <button
                        onClick={handleGetHint}
                        disabled={isLoadingHints || isLoading || isSubmitted}
                        className="flex-1 inline-flex items-center justify-center px-5 py-2.5 border border-dashed border-gray-400 text-base font-medium rounded-lg shadow-sm text-gray-700 bg-gray-50 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all disabled:opacity-60"
                    >
                         {isLoadingHints ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                Đang nghĩ...
                            </>
                         ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                                Nhờ Thầy Duy gợi ý
                            </>
                         )}
                    </button>
                    
                    {!isSubmitted ? (
                        <>
                            <button
                                onClick={handleCheck}
                                disabled={!studentAnswer.trim() || isLoading}
                                className="flex-1 inline-flex items-center justify-center px-5 py-2.5 border border-gray-300 text-base font-medium rounded-lg shadow-sm text-gray-800 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-gray-200 transition-all"
                            >
                                {isLoading ? 'Đang chấm...' : 'Kiểm tra bài làm'}
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={!studentAnswer.trim() || isLoading}
                                className="flex-1 inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-base font-bold rounded-lg shadow-md text-white bg-green-500 hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 transition-all"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                                </svg>
                                Nộp bài
                            </button>
                        </>
                    ) : (
                         <div className="flex-1 inline-flex items-center justify-center px-5 py-2.5 text-base font-bold rounded-lg bg-green-100 text-green-700">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Đã nộp bài thành công!
                        </div>
                    )}

                </div>
                
                {getHintUI()}

            </div>
        </div>
    );
};

export default StudentPracticeView;