const { config } = require('./config');
const { createApp } = require('./app');

const app = createApp({ corsOrigin: config.corsOrigin });
app.listen(config.port, config.host, (e) => {
  if (e) { console.error(e.message); process.exit(1); }
  console.log(`API chạy ở http://${config.host}:${config.port}`);
  // Viết tiếp các bài trả phí còn dở từ lần chạy trước.
  if (config.databaseUrl) app.locals.jobs.chayLai().catch((err) => console.error('Chưa chạy lại được bài dở:', err.code || err.name));
});
