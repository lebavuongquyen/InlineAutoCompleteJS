# InlineAutoCompleteJS

Một thư viện tự động hoàn thành (autocomplete) bất đồng bộ, độc lập với DOM (core logic) được xây dựng bằng JavaScript/Node.js.

Thư viện này cung cấp logic tìm kiếm ưu tiên theo cụm từ và xử lý *case-insensitivity* hiệu quả, đồng thời cho phép tích hợp dễ dàng vào cả môi trường Node.js và trình duyệt (thông qua file build).

## 🚀 Cài Đặt

1.  **Clone Repository:**
    ```bash
    git clone git@github.com:lebavuongquyen/InlineAutoCompleteJS.git
    cd InlineAutoCompleteJS
    ```

2.  **Cài đặt Phụ thuộc:**
    ```bash
    npm install
    ```

## 📦 Sử Dụng Core Logic (Node.js)

Thư viện này có thể được sử dụng trực tiếp trong môi trường Node.js để tính toán gợi ý backend.

```javascript
// index.js
const { InlineAutoComplete } = require('inline-autocomplete-node'); // Hoặc require('./index')

const ac = new InlineAutoComplete({
    data: ["Apple Mac", "Async Data Flow", "Amazon Web Services"],
    caseSensitive: false
});

async function run() {
    const suggestion = await ac.getMatchingSuggestion("aSy");
    console.log(suggestion); // Output: Async Data Flow
}

run();