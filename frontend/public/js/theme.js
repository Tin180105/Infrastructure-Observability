// Chạy trước khi vẽ trang, để người chọn nền sáng không thấy nền tối lóe lên lúc mở.
try {
  if (localStorage.getItem('ims.theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* trình duyệt chặn lưu: dùng nền tối mặc định */ }
