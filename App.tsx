
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';

// Components
import Header from './components/Header';
import Footer from './components/Footer';
import ProblemInput from './components/ProblemInput';
import ExampleProblems from './components/ExampleProblems';
import ResultDisplay from './components/ResultDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import SavedItemsModal from './components/SavedItemsModal';
import Toast from './components/Toast';
import LoginScreen from './components/LoginScreen';
import TeacherNotification from './components/TeacherNotification';
import AssignmentList from './components/AssignmentList';
import AssignmentManagerModal from './components/AssignmentManagerModal';
import ShareModal from './components/ShareModal';

// Services and Utils
import { 
  generateImageFromProblem, 
  generateSpeechFromProblem, 
  generateSolutionGuidance,
  generateNewExampleProblems,
  generateSimilarProblems,
  analyzeProblemImage
} from './services/geminiService';
import { addWatermark } from './utils/imageUtils';
import { initDB, saveData, getAllData, deleteData, getAllStudents, clearStore, StudentAssignment } from './utils/db';

export type AppMode = 'student' | 'teacher';

export interface Submission {
  problemId: string;
  answer: string;
  isCorrect: boolean;
  timestamp: number;
}

export interface Student {
  score: number;
  completedProblems: string[];
  submissions: Submission[];
}

export type StudentData = {
  [studentName: string]: Student;
};

export interface ProblemItem {
  id: string;
  problemText: string;
  imageDataUrl?: string;
  audioDataBase64?: string | null;
  solutionGuidance?: string | null;
}

export default function App() {
  // --- STATE MANAGEMENT ---
  const [appMode, setAppMode] = useState<AppMode | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  // Input and Generation State
  const [problemText, setProblemText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [isGeneratingExamples, setIsGeneratingExamples] = useState(false);
  const [isGeneratingSimilar, setIsGeneratingSimilar] = useState(false);
  const [exampleProblems, setExampleProblems] = useState<string[]>([]);
  
  // Result State
  const [currentProblem, setCurrentProblem] = useState<ProblemItem | null>(null);
  const [similarProblems, setSimilarProblems] = useState<string[] | null>(null);

  // Data Persistence State
  const [savedProblems, setSavedProblems] = useState<ProblemItem[]>([]);
  const [assignedProblems, setAssignedProblems] = useState<ProblemItem[]>([]);
  const [studentData, setStudentData] = useState<StudentData>({});
  const [studentAssignments, setStudentAssignments] = useState<StudentAssignment[]>([]);


  // UI State
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [isAssignmentManagerOpen, setIsAssignmentManagerOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [teacherNotification, setTeacherNotification] = useState<string | null>(null);
  const [isNotificationVisible, setIsNotificationVisible] = useState(false);
  const [deepLinkedProblemId, setDeepLinkedProblemId] = useState<string | null>(null);
  const [shareModalData, setShareModalData] = useState<{ url: string; problemText: string } | null>(null);
  
  // --- COMPUTED STATE ---
  // Fix for error in file App.tsx on line 553: Cannot find name 'problemsForStudent'.
  const problemsForStudent = useMemo(() => {
    if (appMode !== 'student' || !currentUser) return [];
    return assignedProblems.filter(problem => {
      const assignment = studentAssignments.find(sa => sa.problemId === problem.id);
      return assignment?.studentNames.includes(currentUser);
    });
  }, [appMode, currentUser, assignedProblems, studentAssignments]);

  // --- DATA INITIALIZATION ---
  const initializeAndLoadData = useCallback(async () => {
    try {
        const dbReady = await initDB();
        if (dbReady) {
            const [saved, assigned, students, studentAssigns] = await Promise.all([
                getAllData<ProblemItem>('savedProblems'),
                getAllData<ProblemItem>('assignedProblems'),
                getAllStudents(),
                getAllData<StudentAssignment>('studentAssignments')
            ]);
            setSavedProblems(saved);
            setAssignedProblems(assigned);
            setStudentData(students);
            setStudentAssignments(studentAssigns);
        }
    } catch (error) {
        console.error("Failed to initialize DB or load data:", error);
        setToast({ message: 'Không thể tải dữ liệu.', type: 'error' });
    }
  }, []);


  useEffect(() => {
    if (window.location.hash.startsWith('#?problemId=')) {
      const hashQuery = window.location.hash.substring(2);
      const params = new URLSearchParams(hashQuery);
      const problemId = params.get('problemId');

      if (problemId) {
        setDeepLinkedProblemId(problemId);
        window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
      }
    }
    
    const savedMode = localStorage.getItem('appMode') as AppMode;
    const savedUser = localStorage.getItem('currentUser');
    if (savedMode && savedUser) {
      setAppMode(savedMode);
      setCurrentUser(savedUser);
    }
    initializeAndLoadData();
  }, [initializeAndLoadData]);
  
  const handleGenerateNewExamples = useCallback(async () => {
    setIsGeneratingExamples(true);
    try {
      const newProblems = await generateNewExampleProblems();
      setExampleProblems(newProblems);
    } catch (error) {
      setToast({ message: (error as Error).message, type: 'error' });
    } finally {
      setIsGeneratingExamples(false);
    }
  }, []);

  useEffect(() => {
    if (appMode === 'teacher' && exampleProblems.length === 0 && !currentProblem) {
      handleGenerateNewExamples();
    }
  }, [appMode, exampleProblems.length, handleGenerateNewExamples, currentProblem]);

  const handleLogin = async (user: string, pass: string): Promise<boolean> => {
    let mode: AppMode | null = null;
    const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (isEmail(user) && pass === 'teacher@123') {
      mode = 'teacher';
    } else if (pass === '12345') {
      mode = 'student';
    }

    if (mode) {
      localStorage.setItem('appMode', mode);
      localStorage.setItem('currentUser', user);
      setAppMode(mode);
      setCurrentUser(user);
      
      if (mode === 'student' && !studentData[user]) {
        const newStudent: Student = { score: 0, completedProblems: [], submissions: [] };
        await saveData('students', newStudent, user);
        setStudentData(prev => ({...prev, [user]: newStudent}));
      }

      return true;
    }
    return false;
  };

  useEffect(() => {
    if (appMode === 'student' && currentUser && deepLinkedProblemId) {
        const isAssigned = assignedProblems.some(p => {
            if (p.id !== deepLinkedProblemId) return false;
            const assignmentInfo = studentAssignments.find(sa => sa.problemId === p.id);
            return assignmentInfo?.studentNames.includes(currentUser) ?? false;
        });

        if (isAssigned) {
            const problem = assignedProblems.find(p => p.id === deepLinkedProblemId);
            if (problem) {
                handleSelectAssignment(problem);
            }
        } else {
            setToast({ message: 'Bài tập này không được giao cho em.', type: 'error' });
        }
        setDeepLinkedProblemId(null);
    }
  }, [appMode, currentUser, deepLinkedProblemId, assignedProblems, studentAssignments]);
  
  const handleLogout = () => {
    localStorage.removeItem('appMode');
    localStorage.removeItem('currentUser');
    setAppMode(null);
    setCurrentUser(null);
    setProblemText('');
    setCurrentProblem(null);
  };

  const handleImageUpload = async (base64: string) => {
    setIsAnalyzingImage(true);
    try {
      const extractedText = await analyzeProblemImage(base64);
      setProblemText(extractedText);
      setToast({ message: 'Đã trích xuất đề bài thành công!', type: 'success' });
    } catch (error) {
      setToast({ message: (error as Error).message, type: 'error' });
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleGenerate = async () => {
    if (!problemText.trim()) return;

    setIsLoading(true);
    setCurrentProblem(null);
    setSimilarProblems(null);
    try {
      const newId = uuidv4();
      const generatedProblem: ProblemItem = { id: newId, problemText };

      const [imageData, audioData, solutionData] = await Promise.all([
        generateImageFromProblem(problemText).then(addWatermark),
        generateSpeechFromProblem(problemText),
        generateSolutionGuidance(problemText),
      ]);

      generatedProblem.imageDataUrl = imageData;
      generatedProblem.audioDataBase64 = audioData;
      generatedProblem.solutionGuidance = solutionData;

      setCurrentProblem(generatedProblem);
    } catch (error) {
      console.error(error);
      setToast({ message: `Đã xảy ra lỗi: ${(error as Error).message}`, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const [isRegeneratingImage, setIsRegeneratingImage] = useState(false);
  const handleRegenerateImage = async () => {
    if (!currentProblem) return;
    setIsRegeneratingImage(true);
    try {
      const imageData = await generateImageFromProblem(currentProblem.problemText).then(addWatermark);
      setCurrentProblem(prev => prev ? { ...prev, imageDataUrl: imageData } : null);
      setToast({ message: 'Đã tạo lại hình ảnh mới!', type: 'success' });
    } catch (error) {
      setToast({ message: 'Không thể tạo lại hình ảnh.', type: 'error' });
    } finally {
      setIsRegeneratingImage(false);
    }
  };

  const handleReset = () => {
    setProblemText('');
    setCurrentProblem(null);
    setSimilarProblems(null);
  };

  const handleSaveProblem = async () => {
    if (!currentProblem) return;
    try {
      await saveData('savedProblems', currentProblem);
      setSavedProblems(prev => [...prev, currentProblem]);
      setToast({ message: 'Đã lưu thành công!', type: 'success' });
    } catch (error) {
      setToast({ message: 'Lưu thất bại.', type: 'error' });
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await deleteData('savedProblems', id);
      setSavedProblems(prev => prev.filter(item => item.id !== id));
      setToast({ message: 'Đã xóa thành công!', type: 'success' });
    } catch (error) {
      setToast({ message: 'Xóa thất bại.', type: 'error' });
    }
  };

  const handleAssignProblem = async (problem: ProblemItem) => {
    try {
      if(assignedProblems.some(p => p.id === problem.id)) {
        setToast({ message: 'Bài tập này đã có trong danh sách chờ giao.', type: 'error' });
        return;
      }
      await saveData('assignedProblems', problem);
      setAssignedProblems(prev => [...prev, problem]);
      setToast({ message: 'Đã thêm bài vào danh sách chờ giao!', type: 'success' });
    } catch (error) {
      setToast({ message: 'Thêm bài thất bại.', type: 'error' });
    }
  };
  
  const handleShareProblem = async (problem: ProblemItem) => {
    try {
        if (!assignedProblems.some(p => p.id === problem.id)) {
            await saveData('assignedProblems', problem);
            setAssignedProblems(prev => [...prev, problem]);
        }
        
        const shareUrl = new URL(window.location.href);
        shareUrl.search = '';
        shareUrl.hash = `?problemId=${problem.id}`;
        
        setShareModalData({ url: shareUrl.toString(), problemText: problem.problemText });
    } catch (error) {
        setToast({ message: 'Không thể tạo link chia sẻ.', type: 'error' });
    }
  };


  const handleDeleteAssignment = async (id: string) => {
      try {
        await deleteData('assignedProblems', id);
        setAssignedProblems(prev => prev.filter(item => item.id !== id));
        await deleteData('studentAssignments', id);
        setStudentAssignments(prev => prev.filter(item => item.problemId !== id));

        setToast({ message: 'Đã xóa bài tập khỏi danh sách!', type: 'success' });
      } catch (error) {
        setToast({ message: 'Xóa bài tập thất bại.', type: 'error' });
      }
  };

  const handleBulkAssign = async (problems: string[]) => {
      if (problems.length === 0) {
        setToast({ message: 'File không có bài tập nào hợp lệ.', type: 'error' });
        return;
      }
      try {
          let count = 0;
          const newAssignments = [...assignedProblems];
          for (const text of problems) {
              const newProblem: ProblemItem = { id: uuidv4(), problemText: text };
              await saveData('assignedProblems', newProblem);
              newAssignments.push(newProblem);
              count++;
          }
          setAssignedProblems(newAssignments);
          setToast({ message: `Đã thêm thành công ${count} bài tập mới vào danh sách chờ giao!`, type: 'success' });
      } catch (error) {
          setToast({ message: 'Giao bài hàng loạt thất bại.', type: 'error' });
      }
  };
  
  const handleStudentSubmission = async (problemId: string, answer: string, isCorrect: boolean) => {
      if (!currentUser || !studentData[currentUser]) return;
      
      const student = { ...studentData[currentUser] };
      
      const newSubmission: Submission = { problemId, answer, isCorrect, timestamp: Date.now() };
      student.submissions = [...(student.submissions || []), newSubmission];
      
      if (isCorrect && !student.completedProblems.includes(problemId)) {
        student.completedProblems = [...student.completedProblems, problemId];
        student.score = (student.score || 0) + 1;
      }

      await saveData('students', student, currentUser);
      setStudentData(prev => ({ ...prev, [currentUser]: student }));

      const notificationMsg = `${currentUser} vừa nộp bài "${assignedProblems.find(p => p.id === problemId)?.problemText.substring(0, 30)}..." - Kết quả: ${isCorrect ? 'Đúng' : 'Sai'}`;
      setTeacherNotification(notificationMsg);
      setIsNotificationVisible(true);
      setTimeout(() => setIsNotificationVisible(false), 6000);
  };

  const handleGenerateSimilar = async () => {
    if (!currentProblem?.problemText) return;
    setIsGeneratingSimilar(true);
    try {
      const similar = await generateSimilarProblems(currentProblem.problemText);
      setSimilarProblems(similar);
    } catch (error) {
      setToast({ message: (error as Error).message, type: 'error' });
    } finally {
      setIsGeneratingSimilar(false);
    }
  };

  const handleSelectAssignment = async (assignment: ProblemItem) => {
    if (!assignment.imageDataUrl || !assignment.audioDataBase64) {
      setIsLoading(true);
      try {
        const [imageData, audioData] = await Promise.all([
          generateImageFromProblem(assignment.problemText).then(addWatermark),
          generateSpeechFromProblem(assignment.problemText),
        ]);
        const fullAssignment = { ...assignment, imageDataUrl: imageData, audioDataBase64: audioData };
        await saveData('assignedProblems', fullAssignment);
        setAssignedProblems(prev => prev.map(a => a.id === assignment.id ? fullAssignment : a));
        setCurrentProblem(fullAssignment);
      } catch (error) {
        setToast({ message: 'Không thể tải dữ liệu cho bài tập này.', type: 'error' });
      } finally {
        setIsLoading(false);
      }
    } else {
      setCurrentProblem(assignment);
    }
  };

  const handleBulkAddStudents = async (names: string[]) => {
      const newStudentData = { ...studentData };
      let addedCount = 0;
      for (const name of names) {
          if (!newStudentData[name]) {
              const newStudent: Student = { score: 0, completedProblems: [], submissions: [] };
              await saveData('students', newStudent, name);
              newStudentData[name] = newStudent;
              addedCount++;
          }
      }
      setStudentData(newStudentData);
      if (addedCount > 0) {
        setToast({ message: `Đã thêm thành công ${addedCount} học sinh mới.`, type: 'success' });
      } else {
        setToast({ message: `Không có học sinh mới nào được thêm.`, type: 'success' });
      }
  };

  const handleDeleteStudent = async (name: string) => {
      try {
        await deleteData('students', name);
        const newStudentData = { ...studentData };
        delete newStudentData[name];
        setStudentData(newStudentData);
        setToast({ message: `Đã xóa học sinh ${name}.`, type: 'success' });
      } catch (error) {
        setToast({ message: `Xóa học sinh thất bại.`, type: 'error' });
      }
  };

  const handleClearAllStudents = async () => {
      try {
        await clearStore('students');
        setStudentData({});
        setToast({ message: 'Đã xóa toàn bộ danh sách học sinh.', type: 'success' });
      } catch (error) {
        setToast({ message: `Xóa danh sách thất bại.`, type: 'error' });
      }
  };

  const handleUpdateAssignmentsForProblem = async (problemId: string, studentNames: string[]) => {
    try {
      const newAssignment: StudentAssignment = { problemId, studentNames };
      await saveData('studentAssignments', newAssignment);
      setStudentAssignments(prev => {
        const existingIndex = prev.findIndex(a => a.problemId === problemId);
        if (existingIndex > -1) {
          const newAssignments = [...prev];
          newAssignments[existingIndex] = newAssignment;
          return newAssignments;
        } else {
          return [...prev, newAssignment];
        }
      });
      setToast({ message: 'Đã cập nhật giao bài thành công!', type: 'success' });
    } catch (error) {
      setToast({ message: 'Cập nhật giao bài thất bại.', type: 'error' });
    }
  };


  // --- RENDER LOGIC ---

  if (!appMode || !currentUser) {
    const studentNames = Object.keys(studentData || {});
    return <LoginScreen onLogin={handleLogin} studentList={studentNames} />;
  }

  const renderTeacherView = () => (
    <>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <ProblemInput
          problemText={problemText}
          setProblemText={setProblemText}
          onGenerate={handleGenerate}
          isLoading={isLoading}
          onReset={handleReset}
          hasResult={!!currentProblem}
          onImageUpload={handleImageUpload}
          isAnalyzingImage={isAnalyzingImage}
        />
        {!currentProblem && !isLoading && !isAnalyzingImage && (
          <ExampleProblems
            examples={exampleProblems}
            onSelect={(p) => setProblemText(p)}
            isLoading={isLoading}
            onGenerateNew={handleGenerateNewExamples}
            isGeneratingNew={isGeneratingExamples}
          />
        )}
      </div>

      {(isLoading || isAnalyzingImage) && <LoadingSpinner />}
      
      {currentProblem && (
        <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
          <ResultDisplay
            imageSrc={currentProblem.imageDataUrl}
            audioBase64={currentProblem.audioDataBase64}
            problemText={currentProblem.problemText}
            solutionGuidance={currentProblem.solutionGuidance}
            onSave={handleSaveProblem}
            onShareLink={() => handleShareProblem(currentProblem)}
            onCopyProblem={() => {
              navigator.clipboard.writeText(currentProblem.problemText);
              setToast({ message: 'Đã sao chép đề bài!', type: 'success' });
            }}
            onGenerateSimilar={handleGenerateSimilar}
            isGeneratingSimilar={isGeneratingSimilar}
            similarProblems={similarProblems ?? []}
            onSelectSimilar={(p) => {
              setProblemText(p);
              setCurrentProblem(null);
              setSimilarProblems(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            appMode='teacher'
            onAssign={() => handleAssignProblem(currentProblem)}
            isAssigned={assignedProblems.some(p => p.id === currentProblem.id)}
            onReturnToList={handleReset}
            onRegenerateImage={handleRegenerateImage}
            isRegeneratingImage={isRegeneratingImage}
          />
        </div>
      )}
    </>
  );

  const renderStudentView = () => {
    if (isLoading) return <LoadingSpinner />;

    if (currentProblem) {
       return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <ResultDisplay
                appMode='student'
                problemId={currentProblem.id}
                imageSrc={currentProblem.imageDataUrl}
                audioBase64={currentProblem.audioDataBase64}
                problemText={currentProblem.problemText}
                studentName={currentUser}
                onSubmission={handleStudentSubmission}
                onReturnToList={() => setCurrentProblem(null)}
            />
        </div>
       );
    }

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <AssignmentList 
              assignments={problemsForStudent}
              studentData={studentData}
              currentStudent={currentUser!}
              onSelectAssignment={handleSelectAssignment}
              generatingId={isLoading ? currentProblem?.id ?? null : null}
            />
        </div>
    );
  };
  
  const studentScore = studentData[currentUser]?.score ?? 0;

  return (
    <div className="flex flex-col min-h-screen bg-slate-100 text-slate-800">
      <Header
        appMode={appMode}
        onShowSaved={() => setIsSavedModalOpen(true)}
        onLogout={handleLogout}
        studentName={currentUser}
        score={studentScore}
        onManageAssignments={() => setIsAssignmentManagerOpen(true)}
      />
      
      <main className="flex-grow container mx-auto px-4 py-8">
        {appMode === 'teacher' ? renderTeacherView() : renderStudentView()}
      </main>

      <Footer />

      <SavedItemsModal
        isOpen={isSavedModalOpen}
        onClose={() => setIsSavedModalOpen(false)}
        items={savedProblems}
        onDelete={handleDeleteSaved}
      />
       <AssignmentManagerModal
        isOpen={isAssignmentManagerOpen}
        onClose={() => setIsAssignmentManagerOpen(false)}
        assignments={assignedProblems}
        onDeleteAssignment={handleDeleteAssignment}
        onBulkAssign={handleBulkAssign}
        studentData={studentData}
        onBulkAddStudents={handleBulkAddStudents}
        onDeleteStudent={handleDeleteStudent}
        onClearAllStudents={handleClearAllStudents}
        studentAssignments={studentAssignments}
        onUpdateAssignmentsForProblem={handleUpdateAssignmentsForProblem}
      />
      {shareModalData && (
        <ShareModal
            isOpen={!!shareModalData}
            onClose={() => setShareModalData(null)}
            url={shareModalData.url}
            problemText={shareModalData.problemText}
            onCopy={() => setToast({ message: 'Đã sao chép link!', type: 'success' })}
        />
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <TeacherNotification message={teacherNotification} isVisible={isNotificationVisible} />
    </div>
  );
}
