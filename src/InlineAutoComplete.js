// src/InlineAutoComplete.js

/**
 * Class InlineAutoComplete: Cung cấp logic tự động hoàn thành bất đồng bộ,
 * không phụ thuộc vào DOM.
 */
export class InlineAutoComplete {
  /**
   * Khởi tạo thư viện Inline Autocomplete
   * @param {object} options - Cấu hình
   * @param {function|string|array} options.dataGetter/dataUrl/data - Nguồn dữ liệu
   * @param {boolean} options.splitSearchPhrases - Có chia nhỏ chuỗi nhập liệu thành các cụm từ tìm kiếm ưu tiên không. Mặc định là true.
   * @param {boolean} options.caseSensitive - Có phân biệt chữ hoa/thường khi so khớp không. Mặc định là false.
   */
  constructor(options) {
    if (!options) {
      throw new Error(
        "Cần cung cấp đối tượng options để khởi tạo InlineAutoComplete."
      );
    }

    this.splitSearchPhrases =
      options.splitSearchPhrases !== undefined
        ? options.splitSearchPhrases
        : true;
    this.caseSensitive =
      options.caseSensitive !== undefined ? options.caseSensitive : false;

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

  // ----------------------------------------------------
  // PHẦN LOGIC TẠO DATA GETTER
  // ----------------------------------------------------

  createArrayDataGetter(staticArray) {
    const caseSensitive = this.caseSensitive;

    return async (query) => {
      const normalizedQuery = caseSensitive ? query : query.toLowerCase();

      const filteredData = staticArray.filter((item) => {
        const normalizedItem = caseSensitive ? item : item.toLowerCase();
        return normalizedItem.includes(normalizedQuery);
      });
      return filteredData;
    };
  }

  createUrlDataGetter(urlTemplate) {
    // Sử dụng node-fetch hoặc thư viện tương đương nếu chạy Node < 18,
    // nhưng với Node.js hiện đại, fetch đã có sẵn.
    if (typeof global.fetch !== "function") {
      // ⚠️ Cảnh báo: Trong môi trường Node.js cũ, bạn cần cài đặt 'node-fetch'
      console.warn(
        "⚠️ Cảnh báo: fetch() không khả dụng. Cần cài đặt 'node-fetch' hoặc sử dụng Node >= 18."
      );
      // Sử dụng require ở đây nếu bạn muốn hỗ trợ Node cũ: const fetch = require('node-fetch');
    }

    return async (query) => {
      const url = `${urlTemplate}?q=${encodeURIComponent(query)}`;
      try {
        // Giả định fetch() khả dụng trong môi trường Node.js mục tiêu
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(
            `Lỗi mạng: ${response.status} ${response.statusText}`
          );
        }
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.error("Lỗi khi fetch dữ liệu:", error);
        return [];
      }
    };
  }

  // ----------------------------------------------------
  // PHẦN LOGIC TÌM KIẾM
  // ----------------------------------------------------

  /**
   * Tạo danh sách các cụm từ tiềm năng (từ dài nhất đến ngắn nhất) để tìm kiếm.
   */
  getSearchPhrases(text) {
    const trimmedText = text.trim();
    if (!trimmedText) return [];

    if (!this.splitSearchPhrases) {
      return [trimmedText];
    }

    const words = trimmedText.split(/\s+/).filter((word) => word.length > 0);
    const phrases = [];
    phrases.push(trimmedText);

    for (let i = 1; i < words.length; i++) {
      const partialPhrase = words.slice(i).join(" ");
      if (partialPhrase) {
        phrases.push(partialPhrase);
      }
    }

    return [...new Set(phrases)];
  }

  /**
   * Tìm kiếm và xây dựng gợi ý hoàn chỉnh dựa trên input.
   * Đây là hàm chính mà người dùng nên gọi.
   * @param {string} inputValue - Chuỗi người dùng đã nhập.
   * @returns {Promise<string>} Chuỗi gợi ý hoàn chỉnh (dữ liệu gốc + input gốc), hoặc chuỗi rỗng nếu không tìm thấy.
   */
  async getMatchingSuggestion(inputValue) {
    if (!inputValue) {
      return "";
    }

    const searchPhrases = this.getSearchPhrases(inputValue);
    let newFullSuggestion = "";

    for (const phrase of searchPhrases) {
      const targetPhrase = this.caseSensitive ? phrase : phrase.toLowerCase();

      // Chờ đợi kết quả dữ liệu (bất đồng bộ)
      const dataList = await this.dataGetter(phrase);

      // Tìm kiếm gợi ý
      const suggestionMatch = dataList.find((item) => {
        const targetItem = this.caseSensitive ? item : item.toLowerCase();
        // Phải khớp tiền tố
        return targetItem.startsWith(targetPhrase);
      });

      const targetMatchLength = suggestionMatch
        ? this.caseSensitive
          ? suggestionMatch.length
          : suggestionMatch.toLowerCase().length
        : 0;

      if (targetMatchLength > targetPhrase.length) {
        let phraseIndex = -1;

        const targetInput = this.caseSensitive
          ? inputValue
          : inputValue.toLowerCase();
        phraseIndex = targetInput.indexOf(targetPhrase);

        if (phraseIndex !== -1) {
          const prefixBeforePhrase = inputValue.substring(0, phraseIndex);

          // Phần đã gõ khớp (lấy từ inputValue GỐC)
          const typedMatchPart = inputValue.substring(
            phraseIndex,
            phraseIndex + phrase.length
          );

          // Phần còn lại của gợi ý (từ suggestionMatch GỐC)
          const suggestionSuffix = suggestionMatch.substring(
            targetPhrase.length
          );

          newFullSuggestion =
            prefixBeforePhrase + typedMatchPart + suggestionSuffix;
        } else {
          newFullSuggestion = suggestionMatch;
        }

        break;
      }
    }

    return newFullSuggestion;
  }
}
