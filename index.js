// index.js (File Entry Point Chính)
const { InlineAutoComplete } = require("./src/InlineAutoComplete");

// Chỉ export logic browser khi chạy trong môi trường browser (cho webpack)
// Hoặc export cả hai
try {
  const {
    InlineAutoCompleteBrowser,
  } = require("./src/InlineAutoCompleteBrowser");
  module.exports = {
    InlineAutoComplete,
    InlineAutoCompleteBrowser,
  };
} catch (e) {
  // Nếu chạy trong Node.js, chỉ cần export Core
  module.exports = {
    InlineAutoComplete,
  };
}
