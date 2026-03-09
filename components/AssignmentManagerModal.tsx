import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import type { ProblemItem, StudentData, Submission, Student } from '../App';
import type { StudentAssignment } from '../utils/db'; 

// Make XLSX and mammoth available from the script tags in index.html
declare var XLSX: any;
declare var mammoth: any;

interface AssignmentManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignments: ProblemItem[];
  onDeleteAssignment: (id: string) => void;
  onBulkAssign: (problems: string[]) => void;
  studentData: StudentData;
  onBulkAddStudents: (names: string[]) => void;
  onDeleteStudent: (name: string) => void;
  onClearAllStudents: () => void;
  studentAssignments: StudentAssignment[];
  onUpdateAssignmentsForProblem: (problemId: string, studentNames: string[]) => void;
}

type ActiveTab = 'list' | 'bulk' | 'students';

// Sub-component for assigning problems
const AssignProblemView: React.FC<{
  problem: ProblemItem;
  studentData: StudentData;
  studentAssignments: StudentAssignment[];
  onSave: (problemId: string, studentNames: string[]) => void;
  onCancel: () => void;
}> = ({ problem, studentData, studentAssignments, onSave, onCancel }) => {
    
    const allStudentNames = useMemo(() => Object.keys(studentData).sort(), [studentData]);
    
    const previouslyAssigned = useMemo(() => {
        return studentAssignments.find(a => a.problemId === problem.id)?.studentNames || [];
    }, [studentAssignments, problem.id]);

    const [selectedStudents, setSelectedStudents] = useState<Set<string>>(() => new Set(previouslyAssigned));

    useEffect(() => {
        setSelectedStudents(new Set(previouslyAssigned));
    }, [previouslyAssigned]);

    const handleToggleStudent = (name: string) => {
        setSelectedStudents(prev => {
            const newSet = new Set(prev);
            if (newSet.has(name)) {
                newSet.delete(name);
            } else {
                newSet.add(name);
            }
            return newSet;
        });
    };

    const handleSelectAll = () => setSelectedStudents(new Set(allStudentNames));
    const handleDeselectAll = () => setSelectedStudents(new Set());

    const handleSaveChanges = () => {
        onSave(problem.id, Array.from(selectedStudents));
    };
    
    return (
        <div>
            <button onClick={onCancel} className="mb-4 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Quay lại danh sách
            </button>
            <h3 className="text-lg font-bold text-gray-800 mb-1">Giao bài tập cho học sinh:</h3>
            <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded-md border">{problem.problemText}</p>
            
            <div className="flex justify-between items-center my-4">
                <p className="font-semibold text-gray-700">Chọn học sinh ({selectedStudents.size}/{allStudentNames.length}):</p>
                <div className="flex gap-3">
                    <button onClick={handleSelectAll} className="text-sm font-semibold text-blue-600 hover:underline">Chọn tất cả</button>
                    <button onClick={handleDeselectAll} className="text-sm font-semibold text-blue-600 hover:underline">Bỏ chọn tất cả</button>
                </div>
            </div>

            <div className="max-h-60 overflow-y-auto pr-2 space-y-2 border rounded-md p-3 bg-gray-50">
                {allStudentNames.length > 0 ? allStudentNames.map(name => (
                    <div key={name} className="flex items-center p-1 rounded-md hover:bg-gray-100">
                         <input 
                             type="checkbox" 
                             id={`student-assign-${name}`}
                             className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                             checked={selectedStudents.has(name)}
                             onChange={() => handleToggleStudent(name)}
                         />
                         <label htmlFor={`student-assign-${name}`} className="ml-3 block text-sm font-medium text-gray-700 select-none">
                            {name}
                         </label>
                    </div>
                )) : <p className="text-center text-sm text-gray-500 py-4">Chưa có học sinh nào trong danh sách lớp.</p>}
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
                <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Hủy</button>
                <button onClick={handleSaveChanges} className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">Lưu thay đổi</button>
            </div>
        </div>
    );
};


const AssignmentManagerModal: React.FC<AssignmentManagerModalProps> = ({ 
  isOpen, 
  onClose, 
  assignments, 
  onDeleteAssignment, 
  onBulkAssign, 
  studentData,
  onBulkAddStudents,
  onDeleteStudent,
  onClearAllStudents,
  studentAssignments,
  onUpdateAssignmentsForProblem,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const studentFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [assigningProblemId, setAssigningProblemId] = useState<string | null>(null);

  const handleClose = () => {
    setSelectedAssignmentId(null);
    setAssigningProblemId(null);
    setActiveTab('list');
    onClose();
  };

  // --- Data Sanitization ---
  const sanitizedAssignments = useMemo(() => {
    return Array.isArray(assignments)
      ? assignments.filter(item => item && typeof item.id === 'string' && typeof item.problemText === 'string')
      : [];
  }, [assignments]);
  
  const sanitizedStudentData = useMemo(() => {
    const data: StudentData = {};
    if (!studentData || typeof studentData !== 'object') {
        return data;
    }
    for (const [studentName, studentValue] of Object.entries(studentData)) {
        if (!studentValue || typeof studentValue !== 'object') continue;
        
        const student = studentValue as Student;

        const validCompletedProblems = Array.isArray(student.completedProblems)
            ? student.completedProblems.filter((p): p is string => typeof p === 'string')
            : [];
        
        const validSubmissions: Submission[] = [];
        if (Array.isArray(student.submissions)) {
            for (const sub of student.submissions) {
                if (sub && typeof sub === 'object' && typeof sub.problemId === 'string' && typeof sub.isCorrect === 'boolean') {
                    validSubmissions.push({
                        problemId: sub.problemId,
                        answer: String(sub.answer ?? ''),
                        isCorrect: sub.isCorrect,
                        timestamp: typeof sub.timestamp === 'number' ? sub.timestamp : 0,
                    });
                }
            }
        }

        data[String(studentName)] = {
            score: typeof student.score === 'number' ? student.score : 0,
            completedProblems: validCompletedProblems,
            submissions: validSubmissions,
        };
    }
    return data;
  }, [studentData]);
  // --- End Data Sanitization ---

  const submissionStats = useMemo(() => {
    const stats = new Map<string, number>();
    for (const assignment of sanitizedAssignments) {
      let count = 0;
      for (const student of Object.values(sanitizedStudentData)) {
        if ((student as Student).submissions.some(sub => sub.problemId === assignment.id)) {
          count++;
        }
      }
      stats.set(assignment.id, count);
    }
    return stats;
  }, [sanitizedAssignments, sanitizedStudentData]);

  const selectedAssignmentSubmissions = useMemo(() => {
    if (!selectedAssignmentId) return [];

    type SubmissionDetail = Submission & { studentName: string };
    const submissions: SubmissionDetail[] = [];

    for (const [studentName, student] of Object.entries(sanitizedStudentData)) {
      for (const sub of (student as Student).submissions) {
        if (sub.problemId === selectedAssignmentId) {
          submissions.push({ ...sub, studentName });
        }
      }
    }
    submissions.sort((a, b) => b.timestamp - a.timestamp); 
    return submissions;
  }, [selectedAssignmentId, sanitizedStudentData]);


  const handleConfirmDelete = (e: React.MouseEvent, id: string, problemText: string) => {
    e.stopPropagation(); 
    const confirmationMessage = `Bạn có chắc chắn muốn XÓA bài tập này không?\n\n"${String(problemText)}"\n\nThao tác này sẽ xóa bài tập khỏi hệ thống và thu hồi bài đã giao cho học sinh.`;
    if (window.confirm(confirmationMessage)) {
      onDeleteAssignment(id);
    }
  };

  const processExcelFile = useCallback((file: File) => {
    if (file && (file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || file.name.endsWith('.xlsx'))) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        try {
          const data = e.target?.result;
          // Sử dụng 'array' để hỗ trợ tốt hơn cho các bảng mã Unicode (tiếng Việt)
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const json = XLSX.utils.sheet_to_json(worksheet) as any[];

          const problems = json
            .map(row => row['NoiDungDeBai'])
            .filter((text): text is string => typeof text === 'string' && text.trim() !== '');
          
          onBulkAssign(problems);
          if (problems.length > 0) {
            setActiveTab('list');
          } else {
             alert("Không tìm thấy dữ liệu trong file Excel. Vui lòng kiểm tra lại tên cột 'NoiDungDeBai'.");
          }
        } catch (error) {
          console.error("Error processing Excel file:", error);
          alert("File Excel không hợp lệ hoặc sai định dạng. Vui lòng sử dụng file mẫu.");
        }
      };
      
      // Cấu hình Failed: Xử lý khi đọc file thất bại
      reader.onerror = () => {
        alert("Đọc file thất bại. Vui lòng kiểm tra lại file và thử lại.");
      }

      // Sử dụng readAsArrayBuffer thay vì BinaryString để tránh lỗi font (bảng mã)
      reader.readAsArrayBuffer(file);
    } else {
      alert("Vui lòng chỉ tải lên file Excel (.xlsx).");
    }
  }, [onBulkAssign]);

  const processWordFile = useCallback((file: File) => {
    if (file && (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx'))) {
        const reader = new FileReader();
        reader.onload = async (e) => {
            const arrayBuffer = e.target?.result;
            if (arrayBuffer instanceof ArrayBuffer) {
                try {
                    const result = await mammoth.extractRawText({ arrayBuffer });
                    
                    // Warning handling for mammoth
                    if (result.messages && result.messages.length > 0) {
                        console.warn("Word import warnings:", result.messages);
                    }

                    const names = result.value
                        .split('\n')
                        .map((name: string) => name.trim())
                        .filter((name: string) => name.length > 0);
                    
                    if (names.length > 0) {
                        onBulkAddStudents(names);
                    } else {
                        alert("Không tìm thấy tên học sinh nào trong file.");
                    }
                } catch (error) {
                    console.error("Error processing Word file:", error);
                    alert("File Word không hợp lệ hoặc bị lỗi.");
                }
            }
        };
        // Cấu hình Failed
        reader.onerror = () => {
            alert("Đọc file Word thất bại. Vui lòng thử lại.");
        }
        reader.readAsArrayBuffer(file);
    } else {
        alert("Vui lòng chỉ tải lên file Word (.docx).");
    }
}, [onBulkAddStudents]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      if(activeTab === 'bulk') processExcelFile(e.dataTransfer.files[0]);
      if(activeTab === 'students') processWordFile(e.dataTransfer.files[0]);
    }
  }, [processExcelFile, processWordFile, activeTab]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processExcelFile(e.target.files[0]);
      e.target.value = ''; 
    }
  };

  const handleStudentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processWordFile(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const worksheetData = [
        ['STT', 'NoiDungDeBai'],
        [1, 'Một cửa hàng có 250 kg gạo tẻ, số gạo nếp bằng 2/5 số gạo tẻ. Hỏi cửa hàng có tất cả bao nhiêu ki-lô-gam gạo?'],
        [2, 'Một sân trường hình chữ nhật có chu vi là 120m, chiều dài hơn chiều rộng 10m. Tính diện tích sân trường.'],
        [3, 'Mẹ mua 4 tá bút chì hết 96000 đồng. Hỏi nếu mẹ mua 8 cái bút chì như thế thì hết bao nhiêu tiền?'],
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    worksheet['!cols'] = [{ wch: 5 }, { wch: 100 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachBaiTap');
    XLSX.writeFile(workbook, 'Mau_Giao_Bai_Hang_Loat.xlsx');
  };
  
  const TabButton: React.FC<{tabId: ActiveTab; children: React.ReactNode}> = ({ tabId, children }) => (
     <button
        onClick={() => { setActiveTab(tabId); setSelectedAssignmentId(null); }}
        className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${activeTab === tabId ? 'bg-white border-b-0 text-blue-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
        role="tab"
        aria-selected={activeTab === tabId}
     >
        {children}
     </button>
  );
  
  if (!isOpen) {
    return null;
  }
  
  const selectedAssignment = sanitizedAssignments.find(a => a.id === selectedAssignmentId);
  const problemToAssign = sanitizedAssignments.find(a => a.id === assigningProblemId);

  const renderDetailView = () => (
    <div>
        <button onClick={() => setSelectedAssignmentId(null)} className="mb-4 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            Quay lại danh sách
        </button>
        <h3 className="text-lg font-bold text-gray-800 mb-1">Thống kê bài tập:</h3>
        <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded-md border">{String(selectedAssignment?.problemText)}</p>
        
        {selectedAssignmentSubmissions.length === 0 ? (
            <div className="text-center text-gray-500 py-6">
                <p>Chưa có học sinh nào nộp bài tập này.</p>
            </div>
        ) : (
            <div className="space-y-3">
                {selectedAssignmentSubmissions.map((sub, index) => (
                    <div key={index} className={`p-3 rounded-md border ${sub.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex justify-between items-center mb-2">
                            <p className="font-semibold text-gray-800">{String(sub.studentName)}</p>
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${sub.isCorrect ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                {sub.isCorrect ? 'Đúng' : 'Sai'}
                            </span>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap"><strong>Bài làm:</strong> {sub.answer}</p>
                        <p className="text-xs text-gray-500 mt-2 text-right">{new Date(sub.timestamp).toLocaleString('vi-VN')}</p>
                    </div>
                ))}
            </div>
        )}
    </div>
  );

  const renderListView = () => (
    <div>
      {sanitizedAssignments.length === 0 ? (
        <div className="text-center text-gray-500 py-10 px-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2-2z" /></svg>
            <h3 className="mt-2 text-lg font-semibold text-gray-800">Danh sách bài tập đang trống</h3>
            <p className="mt-1 text-sm">Bạn có thể tạo và giao bài mới từ màn hình chính, hoặc thêm hàng loạt bằng file Excel.</p>
            <button onClick={() => setActiveTab('bulk')} className="mt-4 text-sm font-semibold text-blue-600 hover:underline">Chuyển đến trang "Giao bài hàng loạt" →</button>
        </div>
      ) : (
        <ul className="space-y-3">
        {sanitizedAssignments.map(item => {
          const assignedToCount = studentAssignments.find(a => a.problemId === item.id)?.studentNames.length || 0;
          return (
            <li key={item.id} className="bg-gray-50 rounded-md border flex items-center gap-2 text-left">
                <div className="p-3 flex-grow">
                    <p className="text-sm text-gray-800" title={String(item.problemText)}>{String(item.problemText)}</p>
                    <div className="mt-2 text-xs font-semibold text-gray-600">
                        Đã giao cho {assignedToCount} học sinh.
                    </div>
                </div>
                <div className="flex items-center gap-2 pr-3 flex-shrink-0">
                    <button onClick={() => setSelectedAssignmentId(item.id)} className="px-3 py-1 text-xs font-semibold bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100">
                        Thống kê
                    </button>
                    <button onClick={() => setAssigningProblemId(item.id)} className="px-3 py-1 text-xs font-semibold bg-blue-500 border border-blue-500 text-white rounded-md hover:bg-blue-600">
                        Giao Bài
                    </button>
                    <button onClick={(e) => handleConfirmDelete(e, item.id, String(item.problemText))} className="text-gray-400 hover:text-red-600 p-1 rounded-full" aria-label={`Xóa bài tập: ${item.problemText}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                </div>
            </li>
          );
        })}
        </ul>
      )}
    </div>
  );

  const renderStudentManagerView = () => {
    const studentNames = Object.keys(sanitizedStudentData || {}).sort();

    const handleClearAll = () => {
        if(window.confirm("Bạn có chắc chắn muốn xóa TOÀN BỘ danh sách học sinh không? Thao tác này không thể hoàn tác.")) {
            onClearAllStudents();
        }
    }

    return (
        <div className="flex flex-col space-y-4">
             <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                <p>Tải lên file Word (.docx) chứa danh sách học sinh để thêm vào lớp học. Mỗi tên học sinh phải nằm trên một dòng riêng biệt.</p>
            </div>

            <div 
                onDragOver={handleDragOver} 
                onDragLeave={handleDragLeave} 
                onDrop={handleDrop} 
                onClick={() => studentFileInputRef.current?.click()}
                className={`flex flex-col justify-center items-center p-6 border-2 border-dashed rounded-lg text-center transition-colors cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}
            >
                <input type="file" ref={studentFileInputRef} onChange={handleStudentFileChange} className="hidden" accept=".docx, application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-4-4V7a4 4 0 014-4h2a4 4 0 014 4v1m-4 5h12m0 0l-4-4m4 4l-4 4" /></svg>
                <p className="mt-1 text-sm text-gray-600">Bấm để chọn hoặc kéo thả file Word vào đây</p>
            </div>
            
            <div className="border-t pt-4 space-y-3">
                 <h3 className="text-lg font-bold text-gray-800">Danh sách lớp hiện tại ({studentNames.length})</h3>
                 {studentNames.length > 0 ? (
                    <>
                    <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                        {studentNames.map(name => (
                             <div key={name} className="flex justify-between items-center bg-gray-50 p-2 rounded-md border">
                                <p className="text-sm text-gray-800">{name}</p>
                                <button onClick={() => onDeleteStudent(name)} className="text-gray-400 hover:text-red-600 p-1 rounded-full" aria-label={`Xóa học sinh ${name}`}>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                                </button>
                            </div>
                        ))}
                    </div>
                     <button
                        onClick={handleClearAll}
                        className="w-full mt-2 inline-flex items-center justify-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Xóa toàn bộ danh sách học sinh
                      </button>
                    </>
                 ) : (
                    <p className="text-center text-gray-500 text-sm py-4">Chưa có học sinh nào trong lớp.</p>
                 )}
            </div>
        </div>
    );
  };


  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-manager-title"
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="bg-gray-100 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex justify-between items-center p-4 border-b bg-white rounded-t-lg">
          <h2 id="assignment-manager-title" className="text-xl font-bold text-gray-800">Quản lý</h2>
          <button
            onClick={handleClose}
            className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded-lg py-2 px-3"
            aria-label="Đóng"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>Đóng</span>
          </button>
        </header>

        <div className="px-6 pt-4 border-b border-gray-200 bg-gray-100 flex-wrap" role="tablist">
            <TabButton tabId="list">Bài tập ({sanitizedAssignments.length})</TabButton>
            <TabButton tabId="bulk">Thêm bài hàng loạt</TabButton>
            <TabButton tabId="students">Quản lý Học sinh</TabButton>
        </div>

        <main className="overflow-y-auto p-6 bg-white flex-grow rounded-b-lg">
             {activeTab === 'list' && (
                <div role="tabpanel">
                    {assigningProblemId && problemToAssign ? (
                        <AssignProblemView
                          problem={problemToAssign}
                          studentData={sanitizedStudentData}
                          studentAssignments={studentAssignments}
                          onSave={(problemId, studentNames) => {
                            onUpdateAssignmentsForProblem(problemId, studentNames);
                            setAssigningProblemId(null);
                          }}
                          onCancel={() => setAssigningProblemId(null)}
                        />
                    ) : selectedAssignmentId ? renderDetailView() : renderListView()}
                </div>
            )}
            {activeTab === 'bulk' && (
                <div className="flex flex-col space-y-4" role="tabpanel">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                        <p>Sử dụng file Excel theo mẫu để thêm nhiều bài tập vào danh sách chờ giao cùng lúc. Cột chứa đề bài trong file phải có tiêu đề là <strong>NoiDungDeBai</strong>.</p>
                    </div>

                    <div className="space-y-3">
                        <button 
                            onClick={handleDownloadTemplate}
                            className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                            Tải file mẫu (.xlsx)
                        </button>
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 13a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 13H11V9.414l-1.293 1.293a1 1 0 01-1.414-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L13 9.414V13H5.5z" /><path d="M9 13h2v5a1 1 0 11-2 0v-5z" /></svg>
                            Chọn file Excel để tải lên
                        </button>
                    </div>
                    
                    <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={`mt-4 flex flex-col justify-center items-center p-6 border-2 border-dashed rounded-lg text-center transition-colors ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white'}`}>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-4-4V7a4 4 0 014-4h2a4 4 0 014 4v1m-4 5h12m0 0l-4-4m4 4l-4 4" /></svg>
                        <p className="mt-1 text-sm text-gray-600">Hoặc kéo và thả file vào đây</p>
                    </div>
                </div>
            )}
            {activeTab === 'students' && (
                <div role="tabpanel">
                    {renderStudentManagerView()}
                </div>
            )}
        </main>
      </div>
    </div>
  );
};

export default AssignmentManagerModal;