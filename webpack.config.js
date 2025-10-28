const path = require("path");

module.exports = {
  // 🚨 THAY ĐỔI ENTRY POINT: Trỏ đến file Browser mới
  entry: "./src/InlineAutoCompleteBrowser.js",

  mode: "production",

  output: {
    filename: "InlineAutoComplete.min.js",
    path: path.resolve(__dirname, "dist"),
    libraryTarget: "umd",
    // Tên biến toàn cục (window.InlineAutoCompleteJS.InlineAutoCompleteBrowser)
    library: "InlineAutoCompleteJS",
    globalObject: "this",
    // 🚨 THÊM THUỘC TÍNH: Export Class chính
    libraryExport: "InlineAutoCompleteBrowser",
  },

  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            presets: ["@babel/preset-env"],
          },
        },
      },
    ],
  },
};
