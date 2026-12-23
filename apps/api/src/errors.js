// Lỗi có thông báo an toàn để trả cho người dùng.
class ApiError extends Error {
  constructor(status, ma, loi, them = {}) {
    super(loi);
    this.name = 'ApiError';
    this.status = status;
    this.ma = ma;
    this.them = them;
  }
}

module.exports = { ApiError };
