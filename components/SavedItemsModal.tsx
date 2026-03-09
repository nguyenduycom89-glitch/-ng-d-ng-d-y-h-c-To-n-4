import React, { useState, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import { decodeBase64, decodeAudioData } from '../utils/audioUtils';
import { ProblemItem } from '../App';

interface SavedItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ProblemItem[];
  onDelete: (id: string) => void;
}

// Create a single, shared AudioContext for the modal
const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();


const SavedItemsModal: React.FC<SavedItemsModalProps> = ({ isOpen, onClose, items, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isZipping, setIsZipping] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [decodingId, setDecodingId] = useState<string | null>(null);

  const audioBuffers = useRef<Map<string, AudioBuffer>>(new Map());
  const currentSourceNode = useRef<AudioBufferSourceNode | null>(null);

  const stopCurrentPlayback = () => {
    if (currentSourceNode.current) {
      currentSourceNode.current.onended = null;
      currentSourceNode.current.stop();
      currentSourceNode.current = null;
    }
    setPlayingId(null);
  };
  
  // Effect to handle Escape key press and to stop audio when modal is closed
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
        window.addEventListener('keydown', handleKeyDown);
    } else {
        stopCurrentPlayback();
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);


  const handlePlayPause = async (item: ProblemItem) => {
    const { id, audioDataBase64 } = item;
    
    if (!audioDataBase64) {
      console.warn("No audio data for this item.");
      return;
    }
    if (decodingId) return;

    if (playingId === id) {
      stopCurrentPlayback();
      return;
    }
    
    stopCurrentPlayback();

    let buffer = audioBuffers.current.get(id);

    if (!buffer) {
      setDecodingId(id);
      try {
        const rawData = decodeBase64(audioDataBase64);
        buffer = await decodeAudioData(rawData, audioContext);
        audioBuffers.current.set(id, buffer);
      } catch (error) {
        console.error(`Failed to decode audio for item ${id}:`, error);
        setDecodingId(null);
        return;
      } finally {
        setDecodingId(null);
      }
    }
    
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    source.onended = () => {
      if (currentSourceNode.current === source) {
        setPlayingId(null);
        currentSourceNode.current = null;
      }
    };
    source.start();
    currentSourceNode.current = source;
    setPlayingId(id);
  };

  const handleDownloadAll = async () => {
    if (items.length === 0 || isZipping) return;

    setIsZipping(true);
    const zip = new JSZip();

    for (const item of items) {
        if (!item.imageDataUrl || !item.audioDataBase64) continue; // Skip incomplete items
        const folderName = String(item.problemText).substring(0, 50).replace(/[^a-z0-9]/gi, '_');
        const folder = zip.folder(folderName);

        const imageBase64 = item.imageDataUrl.split(',')[1];
        folder?.file('hinh_anh.png', imageBase64, { base64: true });

        const audioBase64 = item.audioDataBase64;
        folder?.file('loi_thoai.wav', audioBase64, { base64: true });

        folder?.file('de_bai.txt', String(item.problemText));
    }

    try {
        const content = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = 'cac_bai_toan_da_luu.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error("Failed to create zip file", error);
        alert("Đã có lỗi xảy ra khi nén file. Vui lòng thử lại.");
    } finally {
        setIsZipping(false);
    }
  };

  const handleConfirmDelete = (id: string, problemText: string) => {
    const confirmationMessage = `Bạn có chắc chắn muốn xóa bài toán:\n\n"${String(problemText)}"\n\nThao tác này không thể hoàn tác.`;
    if (window.confirm(confirmationMessage)) {
      onDelete(id);
    }
  };

  const filteredItems = items.filter(item =>
    String(item.problemText).toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex flex-wrap justify-between items-center gap-4 p-4 border-b sticky top-0 bg-white z-10">
          <h2 id="modal-title" className="text-xl font-bold text-gray-800">Các mục đã lưu ({items.length})</h2>
          <div className="flex-grow flex justify-center min-w-[200px]">
             <div className="relative w-full max-w-xs">
                <input
                    type="search"
                    placeholder="Tìm kiếm theo đề bài..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border rounded-full text-sm focus:ring-2 focus:ring-blue-400"
                    disabled={items.length === 0}
                />
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
                onClick={handleDownloadAll}
                disabled={items.length === 0 || isZipping}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                {isZipping ? 'Đang nén...' : 'Tải tất cả (.zip)'}
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 rounded-full p-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Đóng"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <main className="overflow-y-auto p-6 bg-gray-50">
          {filteredItems.length === 0 ? (
            <div className="text-center text-gray-500 py-16">
              <p className="font-semibold text-lg">{searchTerm ? 'Không tìm thấy kết quả phù hợp' : 'Bạn chưa lưu mục nào.'}</p>
              <p className="text-sm mt-2">{searchTerm ? 'Hãy thử một từ khóa tìm kiếm khác.' : 'Hãy tạo một minh họa và lưu lại nhé!'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredItems.map(item => (
                <div key={item.id} className="relative bg-gray-200 rounded-lg overflow-hidden shadow-md group">
                    {item.imageDataUrl ? (
                      <img
                        src={item.imageDataUrl}
                        alt={`Minh họa cho: ${item.problemText}`}
                        className="aspect-square w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="aspect-square w-full bg-gray-300 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}

                    <button
                        onClick={() => handleConfirmDelete(item.id, item.problemText)}
                        className="absolute top-1.5 right-1.5 bg-red-600/80 text-white rounded-full p-1 shadow-lg opacity-0 group-hover:opacity-100 hover:scale-110 transition-all focus:outline-none focus:ring-2 focus:ring-red-400"
                        aria-label="Xóa mục này"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                           <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                    </button>
                    
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-2">
                        <button
                            onClick={() => handlePlayPause(item)}
                            disabled={!item.audioDataBase64 || decodingId !== null}
                            className="bg-white/90 hover:bg-white text-blue-600 rounded-full h-8 w-8 flex-shrink-0 flex items-center justify-center shadow-lg hover:scale-110 transition-transform focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label={playingId === item.id ? "Tạm dừng" : "Phát âm thanh"}
                        >
                            {decodingId === item.id ? (
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : playingId === item.id ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1zm5 0a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                </svg>
                            )}
                        </button>
                        <p className="text-white text-xs font-medium truncate flex-grow" title={String(item.problemText)}>
                            {String(item.problemText)}
                        </p>
                    </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SavedItemsModal;