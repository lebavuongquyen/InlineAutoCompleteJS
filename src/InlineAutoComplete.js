// src/InlineAutoComplete.js (Đã fix logic getSearchPhrases)

export class InlineAutoComplete {
  constructor(options) {
    if (!options) {
      throw new Error(
        "Cần cung cấp đối tượng options để khởi tạo InlineAutoComplete."
      );
    }

    // 🚨 searchMode của bạn được quản lý bằng 'splitSearchPhrases'
    this.splitSearchPhrases =
      options.splitSearchPhrases !== undefined
        ? options.splitSearchPhrases
        : true;
    this.caseSensitive =
      options.caseSensitive !== undefined ? options.caseSensitive : false;

    this.suggestionCache = new Map();
    this.MAX_CACHE_SIZE = options.maxCacheSize || 200;
    this.MAX_QUERY_LENGTH = options.maxQueryLength || 300;

    if (typeof options.dataGetter === "function") {
      this.dataGetter = options.dataGetter;
    } else if (
      typeof options.dataUrl === "string" &&
      options.dataUrl.length > 0
    ) {
      this.dataGetter = this.createUrlDataGetter(options.dataUrl);
    } else if (Array.isArray(options.data)) {
      this.dataGetter = this.createArrayDataGetter(options.data);
    } else {
      throw new Error(
        "Lỗi: Phải cung cấp dataGetter (function), dataUrl (string), hoặc data (array)."
      );
    }
  }

  // ... (createArrayDataGetter, createUrlDataGetter giữ nguyên)

  /**
   * 🚨 SỬA LẠI: Tạo danh sách Fallback Lũy tiến
   * Ví dụ: "Async Data Flow Amazon"
   * Sẽ tạo:
   * 1. "Async Data Flow Amazon"
   * 2. "Data Flow Amazon"
   * 3. "Flow Amazon"
   * 4. "Amazon"
   */
  getSearchPhrases(text) {
    if (!text) return [];

    const trimmedText = text.trim();
    if (!this.splitSearchPhrases) {
      return [trimmedText]; // Chế độ đơn giản: chỉ tìm toàn bộ chuỗi
    }

    const phrases = [];
    const parts = trimmedText.split(/\s+/).filter((p) => p.length > 0);

    // Tạo danh sách lặp lại, bỏ dần từ đầu
    for (let i = 0; i < parts.length; i++) {
      phrases.push(parts.slice(i).join(" "));
    }

    // Mảng kết quả đã được sắp xếp từ dài nhất đến ngắn nhất
    return phrases;
  }

  /**
   * Quản lý kích thước Cache (LRU: Least Recently Used)
   */
  manageCache(query, suggestion) {
    if (this.suggestionCache.size >= this.MAX_CACHE_SIZE) {
      const firstKey = this.suggestionCache.keys().next().value;
      this.suggestionCache.delete(firstKey);
    }
    this.suggestionCache.set(query, suggestion);
  }

  /**
   * Tìm kiếm và xây dựng gợi ý hoàn chỉnh (Logic ghép chuỗi đã chính xác)
   */
  async getMatchingSuggestion(inputValue) {
    if (!inputValue) {
      return "";
    }

    if (inputValue.length > this.MAX_QUERY_LENGTH) {
      return "";
    }

    // Dùng inputValue (chưa trim) làm cache key
    const cacheKey = this.caseSensitive ? inputValue : inputValue.toLowerCase();

    if (this.suggestionCache.has(cacheKey)) {
      const cachedSuggestion = this.suggestionCache.get(cacheKey);
      this.suggestionCache.delete(cacheKey);
      this.suggestionCache.set(cacheKey, cachedSuggestion);
      return cachedSuggestion;
    }

    const searchPhrases = this.getSearchPhrases(inputValue);
    let finalSuggestion = "";

    for (const phrase of searchPhrases) {
      const targetPhrase = this.caseSensitive ? phrase : phrase.toLowerCase();
      const dataList = await this.dataGetter(phrase);

      const suggestionMatch = dataList.find((item) => {
        const targetItem = this.caseSensitive ? item : item.toLowerCase();
        return targetItem.startsWith(targetPhrase);
      });

      if (suggestionMatch) {
        // 🚨 LOGIC GHÉP CHUỖI:
        // Tìm vị trí của cụm từ khớp (phrase) trong input
        const normalizedInput = this.caseSensitive
          ? inputValue
          : inputValue.toLowerCase();
        // Dùng lastIndexOf để đảm bảo khớp với từ cuối cùng (ví dụ: "Amazon")
        const phraseIndex = normalizedInput.lastIndexOf(targetPhrase);

        if (phraseIndex !== -1) {
          // Lấy phần prefix (ví dụ: "Async Data Flow ")
          const prefixBeforePhrase = inputValue.substring(0, phraseIndex);

          // Lấy phần suffix (ví dụ: " Web Services")
          const finalSuffix = suggestionMatch.substring(targetPhrase.length);

          if (finalSuffix.length > 0 || phrase === suggestionMatch) {
            // Lấy phần khớp từ suggestion (Fix Casing) (ví dụ: "Amazon")
            const matchedPrefixFromSuggestion = suggestionMatch.substring(
              0,
              targetPhrase.length
            );

            // Ghép lại
            finalSuggestion =
              prefixBeforePhrase + matchedPrefixFromSuggestion + finalSuffix;

            break;
          }
        }
      }
    }

    this.manageCache(cacheKey, finalSuggestion);
    return finalSuggestion;
  }
}
