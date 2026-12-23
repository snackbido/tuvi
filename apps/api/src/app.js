const express = require('express');
const { ApiError } = require('./errors');
const charts = require('./routes/charts');
const taoReadings = require('./routes/readings');
const taoOrders = require('./routes/orders');
const taoPayments = require('./routes/payments');
const taoMe = require('./routes/me');
const taoAdmin = require('./routes/admin');
const { config } = require('./config');
const dbMacDinh = require('./db');
const { goiGemini } = require('./core/gemini');
const { taoJobs } = require('./services/reading-jobs');
const { taoGioiHan, khoPostgres } = require('./services/rate-limit');

function createApp({ corsOrigin = '', readings, db = dbMacDinh, cauHinh = config, goiMoHinh = goiGemini, xinTaoDon } = {}) {
  const app = express();
  const jobs = taoJobs({ db, goiMoHinh });
  app.locals.jobs = jobs;
  const xinDon = xinTaoDon || taoGioiHan({ kho: khoPostgres(db.query), toiDa: 30, biMat: cauHinh.ipHashSecret, action: 'tao_don' });
  app.disable('x-powered-by');

  if (corsOrigin) {
    app.use((req, res, next) => {
      res.set('Access-Control-Allow-Origin', corsOrigin);
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      next();
    });
  }
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/charts', charts);
  app.use('/api/readings', taoReadings(readings));
  app.use('/api', taoOrders({ db, cauHinh, jobs, xinTaoDon: xinDon }));
  app.use('/api', taoPayments({ db, cauHinh, jobs }));
  app.use('/api/me', taoMe({ db, jobs }));
  app.use('/api/admin', taoAdmin({ db, cauHinh, jobs }));

  app.use((req, res) => res.status(404).json({ loi: 'Không có đường dẫn này', ma: 'KHONG_TIM_THAY' }));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof ApiError) return res.status(err.status).json({ loi: err.message, ma: err.ma, ...err.them });
    if (err.type === 'entity.too.large') return res.status(413).json({ loi: 'Dữ liệu gửi lên quá lớn', ma: 'QUA_LON' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ loi: 'Dữ liệu gửi lên không đọc được', ma: 'JSON_SAI' });
    // Không ghi err.message: có thể chứa ngày giờ sinh, prompt hay khóa.
    console.error(`Lỗi ${err.name} tại ${req.method} ${req.path}\n${String(err.stack).split('\n').filter((d) => d.trim().startsWith('at ')).slice(0, 5).join('\n')}`);
    res.status(500).json({ loi: 'Máy chủ gặp lỗi, thử lại sau', ma: 'LOI_MAY_CHU' });
  });

  return app;
}

module.exports = { createApp };
