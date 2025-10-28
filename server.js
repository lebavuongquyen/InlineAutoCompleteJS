const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;

// Các loại nội dung được hỗ trợ
const MIME_TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  let filePath = req.url === "/" ? "/index.html" : req.url;

  // Nếu yêu cầu file build, tìm nó trong thư mục dist
  if (
    filePath.endsWith(".js") &&
    filePath.includes("InlineAutoComplete.min.js")
  ) {
    filePath = path.join("dist", path.basename(filePath));
  }

  const absolutePath = path.join(__dirname, filePath);
  const ext = path.extname(absolutePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(absolutePath, (err, content) => {
    if (err) {
      if (err.code === "ENOENT") {
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end(`<h1>404 Not Found</h1><p>File not found: ${filePath}</p>`);
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${err.code}`);
      }
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content, "utf-8");
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server demo đang chạy tại http://localhost:${PORT}`);
  console.log("Vui lòng truy cập trình duyệt để kiểm tra.");
});
