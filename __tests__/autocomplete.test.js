const { InlineAutoComplete } = require("../index");

describe("InlineAutoComplete Core Logic (Node.js)", () => {
  // Dữ liệu mẫu đơn giản
  const staticData = [
    "Async Data Flow",
    "Apple Mac",
    "Amazon Web Services",
    "async-await",
  ];

  // 1. Test trường hợp đơn giản với dữ liệu tĩnh
  test("should match and suggest for static data (case insensitive)", async () => {
    const ac = new InlineAutoComplete({
      data: staticData,
      caseSensitive: false,
    });

    let suggestion = await ac.getMatchingSuggestion("a");
    expect(suggestion).toBe("A" + "sync Data Flow".substring(1)); // Chữ A được giữ nguyên từ data, phần còn lại từ input

    suggestion = await ac.getMatchingSuggestion("appl");
    expect(suggestion).toBe("Apple Mac");

    suggestion = await ac.getMatchingSuggestion("apple m");
    expect(suggestion).toBe("Apple Mac");

    suggestion = await ac.getMatchingSuggestion("no match");
    expect(suggestion).toBe("");
  });

  // 2. Test trường hợp phân biệt chữ hoa/thường
  test("should only match if case is correct (case sensitive)", async () => {
    const ac = new InlineAutoComplete({
      data: staticData,
      caseSensitive: true,
    });

    let suggestion = await ac.getMatchingSuggestion("a");
    expect(suggestion).toBe("async-await"); // Chỉ khớp với 'a' thường

    suggestion = await ac.getMatchingSuggestion("A");
    expect(suggestion).toBe("Async Data Flow"); // Chỉ khớp với 'A' hoa
  });

  // 3. Test logic ưu tiên cụm từ (splitSearchPhrases)
  test("should prioritize matching the longest phrase", async () => {
    const data = ["Go Home", "Home sweet Home", "sweet"];
    const ac = new InlineAutoComplete({
      data: data,
      splitSearchPhrases: true,
    });

    let suggestion = await ac.getMatchingSuggestion("go h");
    expect(suggestion).toBe("Go Home");

    // Giả sử input là "h" (sẽ tìm thấy cả "Home sweet Home" và "Go Home")
    suggestion = await ac.getMatchingSuggestion("h");
    // Logic sẽ tìm được "Home sweet Home" vì nó xuất hiện trước trong data.
    // Cần đảm bảo logic tìm kiếm trả về kết quả hợp lý.
    // Với dataGetter đơn giản, thứ tự trong mảng là quan trọng.
    expect(suggestion).toBe("Home sweet Home");
  });
});
