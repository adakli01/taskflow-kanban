const STORAGE_KEY = "taskflow-kanban-state-v1";

const seedState = {
  sessionUserId: "user-1",
  users: {
    "user-1": { id: "user-1", name: "Demo Kullanıcı", email: "demo@taskflow.local" }
  },
  activeBoardId: "board-1",
  boards: {
    "board-1": {
      id: "board-1",
      ownerId: "user-1",
      title: "Ürün Lansmanı",
      description: "48 saatlik MVP planı",
      columnIds: ["col-1", "col-2", "col-3"]
    }
  },
  columns: {
    "col-1": { id: "col-1", boardId: "board-1", title: "Yapılacak", cardIds: ["card-1", "card-2"] },
    "col-2": { id: "col-2", boardId: "board-1", title: "Devam Ediyor", cardIds: ["card-3"] },
    "col-3": { id: "col-3", boardId: "board-1", title: "Tamamlandı", cardIds: ["card-4"] }
  },
  cards: {
    "card-1": {
      id: "card-1",
      boardId: "board-1",
      columnId: "col-1",
      title: "Kimlik akışını netleştir",
      description: "Kayıt ve giriş ekranlarının metinlerini son haline getir.",
      label: "Ürün",
      assignee: "Ayşe",
      dueDate: "2026-05-02"
    },
    "card-2": {
      id: "card-2",
      boardId: "board-1",
      columnId: "col-1",
      title: "Mobil taşıma modunu test et",
      description: "Dar ekranda kart menüsünden taşıma deneyimini kontrol et.",
      label: "QA",
      assignee: "Can",
      dueDate: "2026-05-03"
    },
    "card-3": {
      id: "card-3",
      boardId: "board-1",
      columnId: "col-2",
      title: "Kart düzenleme paneli",
      description: "Başlık, açıklama, etiket, sorumlu ve teslim tarihi alanlarını bağla.",
      label: "Frontend",
      assignee: "Mert",
      dueDate: "2026-05-01"
    },
    "card-4": {
      id: "card-4",
      boardId: "board-1",
      columnId: "col-3",
      title: "Veri modelini kur",
      description: "Board, sütun ve kart ilişkilerini localStorage üzerinde kalıcı hale getir.",
      label: "Mimari",
      assignee: "Ece",
      dueDate: "2026-04-30"
    }
  },
  activity: [
    { id: "act-1", boardId: "board-1", text: "Demo board oluşturuldu.", time: Date.now() - 1000 * 60 * 24 }
  ]
};

const app = document.querySelector("#app");
let state = loadState();
let dragging = null;
let editingCardId = null;
let movingCardId = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved && saved.boards ? saved : structuredClone(seedState);
  } catch {
    return structuredClone(seedState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function activeUser() {
  return state.users[state.sessionUserId];
}

function activeBoard() {
  return state.boards[state.activeBoardId];
}

function boardColumns(board = activeBoard()) {
  return board.columnIds.map((id) => state.columns[id]).filter(Boolean);
}

function columnCards(column) {
  return column.cardIds.map((id) => state.cards[id]).filter(Boolean);
}

function addActivity(text) {
  state.activity.unshift({ id: uid("act"), boardId: state.activeBoardId, text, time: Date.now() });
  state.activity = state.activity.slice(0, 30);
}

function render() {
  const user = activeUser();
  if (!user) {
    renderAuth();
    return;
  }

  const board = activeBoard();
  app.innerHTML = `
    <main class="shell">
      <aside class="sidebar">
        <div class="brand">
          <span class="brand-mark">TF</span>
          <div>
            <strong>TaskFlow</strong>
            <small>Kanban yönetim tahtası</small>
          </div>
        </div>
        <section class="user-box">
          <span>${escapeHtml(user.name)}</span>
          <small>${escapeHtml(user.email)}</small>
          <button class="ghost-button" data-action="logout">Çıkış</button>
        </section>
        <section class="board-list">
          <div class="section-title">Boardlar</div>
          ${Object.values(state.boards)
            .filter((item) => item.ownerId === user.id)
            .map((item) => `
              <button class="board-tab ${item.id === board.id ? "active" : ""}" data-board-id="${item.id}">
                ${escapeHtml(item.title)}
              </button>
            `)
            .join("")}
          <form class="quick-form" data-form="board">
            <input name="title" placeholder="Yeni board" required maxlength="36" />
            <button title="Board ekle">+</button>
          </form>
        </section>
        <section class="activity">
          <div class="section-title">Aktivite</div>
          ${state.activity
            .filter((item) => item.boardId === board.id)
            .slice(0, 8)
            .map((item) => `<p>${escapeHtml(item.text)}<small>${relativeTime(item.time)}</small></p>`)
            .join("") || "<p>Henüz aktivite yok.</p>"}
        </section>
      </aside>
      <section class="workspace">
        <header class="topbar">
          <div>
            <h1>${escapeHtml(board.title)}</h1>
            <p>${escapeHtml(board.description || "Sütunlar arasında kartları taşıyarak işi akıt.")}</p>
          </div>
          <div class="top-actions">
            <button class="secondary-button" data-action="rename-board">Board düzenle</button>
            <button class="primary-button" data-action="add-column">Sütun ekle</button>
          </div>
        </header>
        ${movingCardId ? renderMoveBanner() : ""}
        <div class="kanban" data-board="${board.id}">
          ${boardColumns(board).map(renderColumn).join("")}
        </div>
      </section>
    </main>
    ${editingCardId ? renderCardModal(state.cards[editingCardId]) : ""}
  `;

  bindEvents();
}

function renderAuth() {
  app.innerHTML = `
    <main class="auth-page">
      <section class="auth-panel">
        <div class="brand large"><span class="brand-mark">TF</span><strong>TaskFlow</strong></div>
        <h1>Ekibin için Kanban tahtası</h1>
        <form data-form="auth">
          <label>Ad Soyad<input name="name" required placeholder="Demo Kullanıcı" /></label>
          <label>E-posta<input name="email" type="email" required placeholder="demo@taskflow.local" /></label>
          <button class="primary-button">Hesap oluştur ve gir</button>
        </form>
      </section>
    </main>
  `;
  bindEvents();
}

function renderColumn(column) {
  const cards = columnCards(column);
  return `
    <section class="column" data-column-id="${column.id}">
      <header class="column-header">
        <div>
          <h2>${escapeHtml(column.title)}</h2>
          <span>${cards.length} kart</span>
        </div>
        <div class="icon-actions">
          <button title="Sütunu sola taşı" data-action="move-column-left" data-column-id="${column.id}">‹</button>
          <button title="Sütunu sağa taşı" data-action="move-column-right" data-column-id="${column.id}">›</button>
        </div>
      </header>
      <div class="drop-zone" data-column-id="${column.id}">
        ${cards.map((card) => renderCard(card)).join("")}
      </div>
      <form class="quick-form card-form" data-form="card" data-column-id="${column.id}">
        <input name="title" placeholder="Kart başlığı" required maxlength="70" />
        <button title="Kart ekle">+</button>
      </form>
    </section>
  `;
}

function renderCard(card) {
  return `
    <article class="task-card ${movingCardId === card.id ? "moving" : ""}" draggable="true" data-card-id="${card.id}">
      <div class="card-meta">
        <span class="label">${escapeHtml(card.label || "Genel")}</span>
        ${card.dueDate ? `<time>${formatDate(card.dueDate)}</time>` : ""}
      </div>
      <h3>${escapeHtml(card.title)}</h3>
      <p>${escapeHtml(card.description || "Açıklama yok.")}</p>
      <footer>
        <span>${escapeHtml(card.assignee || "Atanmamış")}</span>
        <div class="icon-actions">
          <button title="Yukarı taşı" data-action="move-card-up" data-card-id="${card.id}">↑</button>
          <button title="Aşağı taşı" data-action="move-card-down" data-card-id="${card.id}">↓</button>
          <button title="Taşıma modu" data-action="toggle-move" data-card-id="${card.id}">⇄</button>
          <button title="Kartı düzenle" data-action="edit-card" data-card-id="${card.id}">✎</button>
        </div>
      </footer>
    </article>
  `;
}

function renderMoveBanner() {
  const card = state.cards[movingCardId];
  return `
    <div class="move-banner">
      <strong>${escapeHtml(card.title)}</strong>
      <span>kartını taşımak için hedef sütuna dokun.</span>
      <button data-action="cancel-move">Vazgeç</button>
    </div>
  `;
}

function renderCardModal(card) {
  return `
    <div class="modal-backdrop" data-action="close-modal">
      <form class="modal" data-form="edit-card">
        <h2>Kart detayları</h2>
        <label>Başlık<input name="title" required maxlength="90" value="${attr(card.title)}" /></label>
        <label>Açıklama<textarea name="description" rows="5">${escapeHtml(card.description || "")}</textarea></label>
        <div class="form-grid">
          <label>Etiket<input name="label" maxlength="24" value="${attr(card.label || "")}" /></label>
          <label>Sorumlu<input name="assignee" maxlength="32" value="${attr(card.assignee || "")}" /></label>
          <label>Son teslim<input name="dueDate" type="date" value="${attr(card.dueDate || "")}" /></label>
        </div>
        <div class="modal-actions">
          <button type="button" class="danger-button" data-action="delete-card" data-card-id="${card.id}">Sil</button>
          <span></span>
          <button type="button" class="secondary-button" data-action="close-modal">Kapat</button>
          <button class="primary-button">Kaydet</button>
        </div>
      </form>
    </div>
  `;
}

function bindEvents() {
  app.querySelectorAll("form").forEach((form) => form.addEventListener("submit", handleSubmit));
  app.querySelectorAll("button[data-action]").forEach((button) => button.addEventListener("click", handleAction));
  app.querySelectorAll(".board-tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeBoardId = button.dataset.boardId;
      movingCardId = null;
      saveState();
      render();
    });
  });
  app.querySelectorAll(".task-card").forEach((card) => {
    card.addEventListener("dragstart", handleDragStart);
    card.addEventListener("dragend", handleDragEnd);
  });
  app.querySelectorAll(".drop-zone").forEach((zone) => {
    zone.addEventListener("dragover", handleDragOver);
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", handleDrop);
    zone.addEventListener("click", handleMoveTarget);
  });
  const backdrop = app.querySelector(".modal-backdrop");
  if (backdrop) {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeModal();
    });
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());

  if (form.dataset.form === "auth") {
    const userId = uid("user");
    const boardId = uid("board");
    state.users[userId] = { id: userId, name: data.name.trim(), email: data.email.trim() };
    state.boards[boardId] = { id: boardId, ownerId: userId, title: "İlk Board", description: "", columnIds: [] };
    state.sessionUserId = userId;
    state.activeBoardId = boardId;
    addDefaultColumns(boardId);
    addActivity("Yeni hesap ve board oluşturuldu.");
  }

  if (form.dataset.form === "board") {
    const boardId = uid("board");
    state.boards[boardId] = {
      id: boardId,
      ownerId: state.sessionUserId,
      title: data.title.trim(),
      description: "",
      columnIds: []
    };
    state.activeBoardId = boardId;
    addDefaultColumns(boardId);
    addActivity(`"${data.title.trim()}" boardu oluşturuldu.`);
  }

  if (form.dataset.form === "card") {
    const column = state.columns[form.dataset.columnId];
    const cardId = uid("card");
    state.cards[cardId] = {
      id: cardId,
      boardId: state.activeBoardId,
      columnId: column.id,
      title: data.title.trim(),
      description: "",
      label: "Genel",
      assignee: activeUser().name,
      dueDate: ""
    };
    column.cardIds.push(cardId);
    addActivity(`"${data.title.trim()}" kartı eklendi.`);
  }

  if (form.dataset.form === "edit-card") {
    const card = state.cards[editingCardId];
    Object.assign(card, {
      title: data.title.trim(),
      description: data.description.trim(),
      label: data.label.trim(),
      assignee: data.assignee.trim(),
      dueDate: data.dueDate
    });
    addActivity(`"${card.title}" kartı güncellendi.`);
    editingCardId = null;
  }

  saveState();
  render();
}

function handleAction(event) {
  const action = event.currentTarget.dataset.action;
  const cardId = event.currentTarget.dataset.cardId;
  const columnId = event.currentTarget.dataset.columnId;

  if (action === "logout") state.sessionUserId = null;
  if (action === "rename-board") renameBoard();
  if (action === "add-column") addColumn();
  if (action === "edit-card") editingCardId = cardId;
  if (action === "close-modal") closeModal();
  if (action === "delete-card") deleteCard(cardId);
  if (action === "toggle-move") movingCardId = movingCardId === cardId ? null : cardId;
  if (action === "cancel-move") movingCardId = null;
  if (action === "move-card-up") moveCardWithinColumn(cardId, -1);
  if (action === "move-card-down") moveCardWithinColumn(cardId, 1);
  if (action === "move-column-left") moveColumn(columnId, -1);
  if (action === "move-column-right") moveColumn(columnId, 1);

  saveState();
  render();
}

function handleDragStart(event) {
  const cardId = event.currentTarget.dataset.cardId;
  dragging = { cardId, fromColumnId: state.cards[cardId].columnId };
  event.currentTarget.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", cardId);
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove("dragging");
  app.querySelectorAll(".drop-zone").forEach((zone) => zone.classList.remove("over"));
  dragging = null;
}

function handleDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add("over");
}

function handleDrop(event) {
  event.preventDefault();
  const toColumnId = event.currentTarget.dataset.columnId;
  const cardId = event.dataTransfer.getData("text/plain") || dragging?.cardId;
  const beforeCard = event.target.closest(".task-card");
  moveCard(cardId, toColumnId, beforeCard?.dataset.cardId);
  event.currentTarget.classList.remove("over");
  saveState();
  render();
}

function handleMoveTarget(event) {
  if (!movingCardId) return;
  const toColumnId = event.currentTarget.dataset.columnId;
  const clickedCard = event.target.closest(".task-card");
  if (clickedCard?.dataset.cardId === movingCardId) return;
  moveCard(movingCardId, toColumnId, clickedCard?.dataset.cardId);
  movingCardId = null;
  saveState();
  render();
}

function moveCard(cardId, toColumnId, beforeCardId) {
  const card = state.cards[cardId];
  if (!card || !state.columns[toColumnId]) return;
  const fromColumn = state.columns[card.columnId];
  const toColumn = state.columns[toColumnId];
  fromColumn.cardIds = fromColumn.cardIds.filter((id) => id !== cardId);
  const insertAt = beforeCardId ? toColumn.cardIds.indexOf(beforeCardId) : -1;
  if (insertAt >= 0) toColumn.cardIds.splice(insertAt, 0, cardId);
  else toColumn.cardIds.push(cardId);
  card.columnId = toColumnId;
  addActivity(`"${card.title}" kartı "${toColumn.title}" sütununa taşındı.`);
}

function moveCardWithinColumn(cardId, direction) {
  const card = state.cards[cardId];
  const column = state.columns[card.columnId];
  const index = column.cardIds.indexOf(cardId);
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= column.cardIds.length) return;
  column.cardIds.splice(index, 1);
  column.cardIds.splice(nextIndex, 0, cardId);
  addActivity(`"${card.title}" kartının sırası değişti.`);
}

function moveColumn(columnId, direction) {
  const board = activeBoard();
  const index = board.columnIds.indexOf(columnId);
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= board.columnIds.length) return;
  board.columnIds.splice(index, 1);
  board.columnIds.splice(nextIndex, 0, columnId);
  addActivity(`"${state.columns[columnId].title}" sütununun sırası değişti.`);
}

function addDefaultColumns(boardId) {
  ["Yapılacak", "Devam Ediyor", "Tamamlandı"].forEach((title) => {
    const columnId = uid("col");
    state.columns[columnId] = { id: columnId, boardId, title, cardIds: [] };
    state.boards[boardId].columnIds.push(columnId);
  });
}

function addColumn() {
  const title = prompt("Sütun adı");
  if (!title?.trim()) return;
  const columnId = uid("col");
  state.columns[columnId] = { id: columnId, boardId: state.activeBoardId, title: title.trim(), cardIds: [] };
  activeBoard().columnIds.push(columnId);
  addActivity(`"${title.trim()}" sütunu eklendi.`);
}

function renameBoard() {
  const board = activeBoard();
  const title = prompt("Board adı", board.title);
  if (!title?.trim()) return;
  const description = prompt("Board açıklaması", board.description || "");
  board.title = title.trim();
  board.description = description?.trim() || "";
  addActivity("Board bilgileri güncellendi.");
}

function deleteCard(cardId) {
  const card = state.cards[cardId];
  if (!card || !confirm(`"${card.title}" silinsin mi?`)) return;
  const column = state.columns[card.columnId];
  column.cardIds = column.cardIds.filter((id) => id !== cardId);
  delete state.cards[cardId];
  editingCardId = null;
  addActivity("Kart silindi.");
}

function closeModal() {
  editingCardId = null;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short" }).format(new Date(value));
}

function relativeTime(time) {
  const minutes = Math.max(1, Math.round((Date.now() - time) / 60000));
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  return `${Math.round(hours / 24)} gün önce`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function attr(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}

render();
