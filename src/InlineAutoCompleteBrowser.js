// src/InlineAutoCompleteBrowser.js (Không thay đổi - Giữ nguyên logic UI-First)

import { InlineAutoComplete as CoreLogic } from "./InlineAutoComplete";

export class InlineAutoCompleteBrowser {
  constructor(options) {
    if (!options.containerId) {
      console.error(
        "Cần cung cấp containerId để khởi tạo InlineAutoCompleteBrowser."
      );
      return;
    }

    this.container = document.getElementById(options.containerId);
    if (!this.container) {
      console.error(`Container ID '${options.containerId}' not found.`);
      return;
    }

    this.coreLogic = new CoreLogic(options);
    this.lastHandleInputTimestamp = 0;
    this.suggestionTimeout = null;

    this.initDOM();
    this.applyStyles();
    this.attachEvents();
  }

  initDOM() {
    this.container.classList.add("iac-container");
    this.container.innerHTML = `
            <div id="iac-ghost-text" class="iac-text-overlay"></div>
            <input type="text" id="iac-user-input" class="iac-text-overlay" autocomplete="off" placeholder="Bắt đầu gõ...">
        `;
    this.ghostElement = this.container.querySelector("#iac-ghost-text");
    this.inputElement = this.container.querySelector("#iac-user-input");
  }

  applyStyles() {
    const style = document.createElement("style");
    style.innerHTML = `
            .iac-container { position: relative; width: 400px; min-height: 38px; border: 1px solid #ccc; border-radius: 4px; background-color: white; overflow: hidden; }
            .iac-text-overlay { font-family: 'Consolas', 'Courier New', monospace; font-size: 16px; padding: 10px; margin: 0; border: none; box-sizing: border-box; line-height: normal; }
            #iac-ghost-text, #iac-user-input { position: absolute; top: 0; left: 0; width: 100%; height: 100%; white-space: pre; }
            #iac-ghost-text { color: #ccc; pointer-events: none; z-index: 1; overflow-x: hidden; }
            #iac-user-input { background: transparent; color: black; caret-color: black; z-index: 2; overflow-x: scroll; }
            .iac-container:focus-within { border-color: #0078d4; box-shadow: 0 0 0 1px #0078d4; }
            #iac-user-input:focus { outline: none; }
            .iac-transparent-text { color: transparent; }
        `;
    document.head.appendChild(style);
  }

  updateGhostText(inputValue, newFullSuggestion) {
    const oldFullSuggestion = this.inputElement.dataset.suggestion || "";

    if (newFullSuggestion === oldFullSuggestion) {
      if (newFullSuggestion) {
        const typedPart = inputValue;
        const suggestedPart = newFullSuggestion.substring(typedPart.length);
        this.ghostElement.innerHTML = `<span class="iac-transparent-text">${typedPart}</span>${suggestedPart}`;
      }
      return;
    }

    if (newFullSuggestion) {
      const typedPart = inputValue;
      const suggestedPart = newFullSuggestion.substring(typedPart.length);

      const newHtml = `<span class="iac-transparent-text">${typedPart}</span>${suggestedPart}`;

      if (this.ghostElement.innerHTML !== newHtml) {
        this.ghostElement.innerHTML = newHtml;
      }
      this.inputElement.dataset.suggestion = newFullSuggestion;
    } else {
      if (oldFullSuggestion) {
        this.ghostElement.innerHTML = "";
        this.inputElement.dataset.suggestion = "";
      }
    }
  }

  async handleInput() {
    const currentTimestamp = Date.now();
    this.lastHandleInputTimestamp = currentTimestamp;

    const inputValue = this.inputElement.value;
    const oldFullSuggestion = this.inputElement.dataset.suggestion || "";

    if (this.suggestionTimeout) {
      clearTimeout(this.suggestionTimeout);
    }

    if (!inputValue) {
      this.updateGhostText("", "");
      return;
    }

    // 🚨 UI-FIRST UPDATE
    let immediateSuggestion = "";

    const isPrefixMatch = this.coreLogic.caseSensitive
      ? oldFullSuggestion.startsWith(inputValue)
      : oldFullSuggestion.toLowerCase().startsWith(inputValue.toLowerCase());

    if (isPrefixMatch) {
      immediateSuggestion = oldFullSuggestion;
    } else {
      immediateSuggestion = "";
    }

    this.updateGhostText(inputValue, immediateSuggestion);

    // 🚨 DEBOUNCING
    this.suggestionTimeout = setTimeout(async () => {
      const newFullSuggestion = await this.coreLogic.getMatchingSuggestion(
        inputValue
      );

      // 🚨 RACE CONDITION FIX
      if (this.lastHandleInputTimestamp !== currentTimestamp) {
        return;
      }

      this.updateGhostText(inputValue, newFullSuggestion);
    }, 150);
  }

  attachEvents() {
    this.inputElement.addEventListener("input", () => this.handleInput());

    this.inputElement.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && this.inputElement.dataset.suggestion) {
        e.preventDefault();

        const completedValue = this.inputElement.dataset.suggestion;

        this.inputElement.value = completedValue;

        // 🚨 FIX TAB KEY
        this.updateGhostText(completedValue, "");

        this.inputElement.setSelectionRange(
          this.inputElement.value.length,
          this.inputElement.value.length
        );

        this.handleInput();
      }
    });

    this.inputElement.addEventListener("scroll", () => {
      this.ghostElement.scrollLeft = this.inputElement.scrollLeft;
    });
  }
}
