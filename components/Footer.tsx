import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-800 text-slate-300 py-6 mt-8">
      <div className="container mx-auto px-4 text-center text-sm">
        <div className="border-t border-slate-700 pt-6">
            <p className="font-bold text-base text-white mb-2">
            PHÁT TRIỂN BỞI THẦY NGUYỄN ĐỨC DUY
            </p>
            <p>GIÁO VIÊN TRƯỜNG TIỂU HỌC NGUYỄN BỈNH KHIÊM</p>
            <p>PHƯỜNG MỸ NGÃI, TỈNH ĐỒNG THÁP - SĐT: 0907804263</p>
            <p className="mt-4 font-semibold text-amber-300 text-xs uppercase">
              BẢN QUYỀN THUỘC VỀ THẦY NGUYỄN ĐỨC DUY - CẤM SAO CHÉP DƯỚI MỌI HÌNH THỨC
            </p>
            <p className="mt-2 text-slate-400 text-xs">
            © 2025 Nguyễn Đức Duy. Mọi quyền được bảo lưu.
            </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;