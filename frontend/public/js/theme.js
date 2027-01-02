// Chạy trước khi vẽ trang: mặc định nền sáng (phong cách IMS N4.7); giữ nền tối nếu người dùng đã chọn.
try {
  const saved = localStorage.getItem('ims.theme');
  document.documentElement.dataset.theme = saved === 'dark' ? 'dark' : 'light';
} catch { /* trình duyệt chặn lưu: dùng nền sáng mặc định */ }
