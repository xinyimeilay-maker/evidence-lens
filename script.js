const state = {
  sentences: [],
  selectedIndex: -1,
  cards: [],
};

const sampleText =
  "山气日夕佳，飞鸟相与还。此中有真意，欲辨已忘言。采菊东篱下，悠然见南山。";

const sourceText = document.querySelector("#sourceText");
const analyzeText = document.querySelector("#analyzeText");
const clearAll = document.querySelector("#clearAll");
const loadSample = document.querySelector("#loadSample");
const rhythmChart = document.querySelector("#rhythmChart");
const sentenceList = document.querySelector("#sentenceList");
const selectedSentence = document.querySelector("#selectedSentence");
const cardEditor = document.querySelector("#cardEditor");
const cardTag = document.querySelector("#cardTag");
const cardNote = document.querySelector("#cardNote");
const cardList = document.querySelector("#cardList");
const buildDraft = document.querySelector("#buildDraft");
const copyDraft = document.querySelector("#copyDraft");
const draftOutput = document.querySelector("#draftOutput");
const charCount = document.querySelector("#charCount");
const sentenceCount = document.querySelector("#sentenceCount");
const longestSentence = document.querySelector("#longestSentence");
const cardCount = document.querySelector("#cardCount");

function splitSentences(text) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  return normalized
    .match(/[^。！？!?；;]+[。！？!?；;]?/g)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function textLength(text) {
  return Array.from(text.replace(/\s/g, "")).length;
}

function analyze() {
  const text = sourceText.value.trim();
  state.sentences = splitSentences(text);
  state.selectedIndex = -1;
  selectedSentence.value = "";
  renderAll();
}

function renderMetrics() {
  const lengths = state.sentences.map(textLength);
  charCount.textContent = textLength(sourceText.value);
  sentenceCount.textContent = state.sentences.length;
  longestSentence.textContent = lengths.length ? Math.max(...lengths) : 0;
  cardCount.textContent = state.cards.length;
}

function renderRhythm() {
  rhythmChart.innerHTML = "";
  if (!state.sentences.length) {
    rhythmChart.innerHTML = '<p class="empty-state">暂无节奏数据。</p>';
    return;
  }

  const lengths = state.sentences.map(textLength);
  const maxLength = Math.max(...lengths, 1);
  state.sentences.forEach((sentence, index) => {
    const row = document.createElement("button");
    row.className = "rhythm-row";
    row.type = "button";
    row.dataset.index = String(index);
    row.innerHTML = `
      <span>第${index + 1}句</span>
      <span class="rhythm-bar" style="width:${Math.max(8, (textLength(sentence) / maxLength) * 100)}%"></span>
      <span>${textLength(sentence)}字</span>
    `;
    row.addEventListener("click", () => selectSentence(index));
    rhythmChart.appendChild(row);
  });
}

function renderSentences() {
  sentenceList.innerHTML = "";
  if (!state.sentences.length) {
    sentenceList.innerHTML = '<li class="empty-state">输入原文后点击“分析文本”。</li>';
    return;
  }

  state.sentences.forEach((sentence, index) => {
    const item = document.createElement("li");
    item.className = `sentence-item${index === state.selectedIndex ? " active" : ""}`;
    item.dataset.index = String(index);
    item.innerHTML = `
      <div class="sentence-meta">第${index + 1}句<br>${textLength(sentence)}字</div>
      <div class="sentence-text">${escapeHtml(sentence)}</div>
    `;
    item.addEventListener("click", () => selectSentence(index));
    sentenceList.appendChild(item);
  });
}

function selectSentence(index) {
  state.selectedIndex = index;
  selectedSentence.value = state.sentences[index] || "";
  renderSentences();
}

function addEvidenceCard(event) {
  event.preventDefault();
  if (state.selectedIndex < 0 || !state.sentences[state.selectedIndex]) {
    selectedSentence.placeholder = "请先从左侧选择一句原文";
    return;
  }

  const note = cardNote.value.trim() || "不足以判断";
  state.cards.push({
    id: crypto.randomUUID(),
    sentenceIndex: state.selectedIndex,
    sentence: state.sentences[state.selectedIndex],
    tag: cardTag.value,
    note,
  });
  cardNote.value = "";
  renderCards();
  renderMetrics();
}

function renderCards() {
  cardList.innerHTML = "";
  if (!state.cards.length) {
    cardList.innerHTML = '<p class="empty-state">暂无证据卡。</p>';
    return;
  }

  state.cards.forEach((card) => {
    const cardEl = document.createElement("article");
    cardEl.className = "evidence-card";
    cardEl.dataset.tag = card.tag;
    cardEl.innerHTML = `
      <div class="card-top">
        <span class="tag">${escapeHtml(card.tag)} · 第${card.sentenceIndex + 1}句</span>
        <button class="remove-card" type="button" data-id="${card.id}">移除</button>
      </div>
      <p class="quote">“${escapeHtml(card.sentence)}”</p>
      <p class="note">${escapeHtml(card.note)}</p>
    `;
    cardEl.querySelector(".remove-card").addEventListener("click", () => {
      state.cards = state.cards.filter((item) => item.id !== card.id);
      renderCards();
      renderMetrics();
    });
    cardList.appendChild(cardEl);
  });
}

function buildCautiousDraft() {
  if (!state.cards.length) {
    draftOutput.value = "不足以判断：尚未建立证据卡。";
    return;
  }

  const lines = state.cards.map((card, index) => {
    const marker = card.tag === "待核" ? "待核" : "可据原文说明";
    return `${index + 1}. ${marker}：${card.note}（依据：第${card.sentenceIndex + 1}句“${card.sentence}”）`;
  });

  draftOutput.value = [
    "以下表述仅依据当前原文和已建立的证据卡：",
    "",
    ...lines,
    "",
    "未被证据卡覆盖的内容，原文未说明。",
  ].join("\n");
}

async function copyDraftText() {
  if (!draftOutput.value.trim()) return;
  await navigator.clipboard.writeText(draftOutput.value);
  copyDraft.textContent = "已复制";
  window.setTimeout(() => {
    copyDraft.textContent = "复制";
  }, 1200);
}

function clearState() {
  sourceText.value = "";
  state.sentences = [];
  state.cards = [];
  state.selectedIndex = -1;
  selectedSentence.value = "";
  cardNote.value = "";
  draftOutput.value = "";
  renderAll();
}

function renderAll() {
  renderMetrics();
  renderRhythm();
  renderSentences();
  renderCards();
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });
}

analyzeText.addEventListener("click", analyze);
clearAll.addEventListener("click", clearState);
loadSample.addEventListener("click", () => {
  sourceText.value = sampleText;
  analyze();
});
cardEditor.addEventListener("submit", addEvidenceCard);
buildDraft.addEventListener("click", buildCautiousDraft);
copyDraft.addEventListener("click", copyDraftText);

renderAll();
