
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Wpisz te same dane Supabase co w poprzednich aplikacjach.
const SUPABASE_URL = "https://stthzulxvinhhogfgmwo.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_qhdCEaArdcaaPNyxM84F9g_WRBrnHtB";

const PEOPLE = [
  "Piotr",
  "Zuza",
  "Jeremiasz",
  "Mama",
  "Tata",
  "Amela",
  "Kamil"
];

const $ = selector => document.querySelector(selector);

const connectionEl = $("#connection");
const addForm = $("#addForm");
const giftInput = $("#giftInput");
const giftsEl = $("#gifts");
const emptyEl = $("#empty");
const statusEl = $("#status");
const toastEl = $("#toast");

const personTabs = $("#personTabs");
const boughtTab = $("#boughtTab");

let db = null;
let gifts = [];
let selectedPerson = "Piotr";
let channel = null;
let toastTimer = null;
let isRefreshing = false;

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2600);
}

function setConnection(label, online = false) {
  connectionEl.textContent = label;
  connectionEl.classList.toggle("online", online);
}

function isBoughtView() {
  return selectedPerson === "Kupione";
}

function getVisibleGifts() {
  if (isBoughtView()) {
    return gifts.filter(gift => gift.purchased);
  }

  return gifts.filter(gift =>
    !gift.purchased && gift.recipient === selectedPerson
  );
}

function renderTabs() {
  personTabs.querySelectorAll(".tab").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.person === selectedPerson
    );
  });

  boughtTab.classList.toggle("active", isBoughtView());

  $("#boughtCount").textContent =
    gifts.filter(gift => gift.purchased).length;
}

function render() {
  renderTabs();

  const boughtView = isBoughtView();
  const visible = getVisibleGifts();

  $("#listTitle").textContent = boughtView
    ? "Kupione prezenty"
    : `Lista: ${selectedPerson}`;

  $("#listSubtitle").textContent = boughtView
    ? "Prezenty już kupione — dla kogo są przeznaczone"
    : `Prezenty, które ${selectedPerson} chciał(a)by otrzymać`;

  addForm.hidden = boughtView;

  $("#giftCount").textContent =
    `${visible.length} ${visible.length === 1 ? "prezent" : "prezentów"}`;

  $("#boughtCount").textContent =
    gifts.filter(gift => gift.purchased).length;

  giftsEl.innerHTML = visible.map(gift => `
    <li class="product" data-id="${escapeText(gift.id)}">
      <div class="product-main">
        <div class="product-name">
          ${escapeText(gift.name)}
        </div>

        ${
          boughtView
            ? `<div class="product-author">
                🎁 Dla: ${escapeText(gift.recipient)}
              </div>`
            : ""
        }
      </div>

      <div class="product-actions">
        ${
          boughtView
            ? `<button
                class="icon-button"
                data-action="restore"
                title="Przywróć na listę"
                aria-label="Przywróć prezent"
              >↶</button>`
            : `<button
                class="icon-button"
                data-action="buy"
                title="Oznacz jako kupione"
                aria-label="Oznacz jako kupione"
              >✓</button>`
        }

        <button
          class="icon-button delete"
          data-action="delete"
          title="Usuń prezent"
          aria-label="Usuń prezent"
        >×</button>
      </div>
    </li>
  `).join("");

  emptyEl.hidden = visible.length !== 0;

  const emptyTitle = emptyEl.querySelector("strong");
  const emptyText = emptyEl.querySelector("span");

  if (boughtView) {
    emptyTitle.textContent = "Nie ma jeszcze kupionych prezentów";
    emptyText.textContent = "Kupione prezenty pojawią się tutaj.";
  } else {
    emptyTitle.textContent = "Tu jest na razie pusto!";
    emptyText.textContent = "Dodaj pierwszy pomysł na prezent.";
  }
}

async function refreshGifts() {
  if (!db || isRefreshing || !navigator.onLine) return;

  isRefreshing = true;

  try {
    const { data, error } = await db
      .from("christmas_list")
      .select("id,name,recipient,purchased,created_at")
      .order("created_at", { ascending: true });

    if (error) throw error;

    gifts = data || [];
    render();
    statusEl.textContent = "";

  } catch (error) {
    console.error("Błąd pobierania prezentów:", error);
    statusEl.textContent = "Nie udało się pobrać listy prezentów.";
  } finally {
    isRefreshing = false;
  }
}

async function addGift(name) {
  const { error } = await db
    .from("christmas_list")
    .insert({
      name,
      recipient: selectedPerson,
      purchased: false
    });

  if (error) {
    console.error(error);
    showToast("Nie udało się dodać prezentu.");
    return;
  }

  giftInput.value = "";
  giftInput.focus();

  showToast("Dodano prezent! 🎁");
  await refreshGifts();
}

async function updateGift(id, purchased) {
  const { error } = await db
    .from("christmas_list")
    .update({ purchased })
    .eq("id", id);

  if (error) {
    console.error(error);
    showToast("Nie udało się zmienić statusu prezentu.");
    return;
  }

  await refreshGifts();
}

async function deleteGift(id) {
  const gift = gifts.find(item => String(item.id) === String(id));

  if (!gift) return;

  const confirmed = confirm(
    `Czy na pewno usunąć prezent „${gift.name}”?`
  );

  if (!confirmed) return;

  const { error } = await db
    .from("christmas_list")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(error);
    showToast("Nie udało się usunąć prezentu.");
    return;
  }

  showToast("Prezent został usunięty.");
  await refreshGifts();
}

personTabs.addEventListener("click", event => {
  const button = event.target.closest("button[data-person]");

  if (!button || !PEOPLE.includes(button.dataset.person)) return;

  selectedPerson = button.dataset.person;
  statusEl.textContent = "";
  render();
});

boughtTab.addEventListener("click", () => {
  selectedPerson = "Kupione";
  statusEl.textContent = "";
  render();
});

addForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!db || isBoughtView()) return;

  const name = giftInput.value.trim();

  if (!name) return;

  await addGift(name);
});

giftsEl.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const li = button.closest("li[data-id]");

  if (!li) return;

  const gift = gifts.find(
    item => String(item.id) === li.dataset.id
  );

  if (!gift) return;

  const action = button.dataset.action;

  button.disabled = true;

  try {
    if (action === "buy") {
      await updateGift(gift.id, true);
    }

    if (action === "restore") {
      await updateGift(gift.id, false);
    }

    if (action === "delete") {
      await deleteGift(gift.id);
    }
  } finally {
    button.disabled = false;
  }
});

function subscribe() {
  if (channel) {
    db.removeChannel(channel);
  }

  channel = db
    .channel("christmas-list-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "christmas_list"
      },
      () => refreshGifts()
    )
    .subscribe(status => {
      setConnection(
        status === "SUBSCRIBED" ? "Połączono" : "Łączenie…",
        status === "SUBSCRIBED"
      );
    });
}

if (
  !SUPABASE_URL.startsWith("https://") ||
  !SUPABASE_ANON_KEY ||
  SUPABASE_URL.includes("WKLEJ_TUTAJ") ||
  SUPABASE_ANON_KEY.includes("WKLEJ_TUTAJ")
) {
  setConnection("Konfiguracja");
  statusEl.textContent = "Uzupełnij dane Supabase w pliku app.js.";
} else {
  db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  render();

  refreshGifts().then(() => subscribe());

  window.addEventListener("online", () => {
    setConnection("Łączenie…");
    refreshGifts();
  });

  window.addEventListener("offline", () => {
    setConnection("Offline");
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.warn("Service Worker:", error));
  });
}
