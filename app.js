
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// WAŻNE: wpisz tutaj swoje dotychczasowe dane Supabase.
// Skopiuj je z app.js aplikacji Rodzinne Zakupy.
const SUPABASE_URL = "https://stthzulxvinhhogfgmwo.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_qhdCEaArdcaaPNyxM84F9g_WRBrnHtB";

const PEOPLE = [
  "Tata",
  "Mama",
  "Kacper",
  "Piotr",
  "Zuza",
  "Mikusa",
  "Kuba",
  "Mateusz",
  "Miłosz",
  "Gustaw"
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
let selectedPerson = "Tata";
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

// Sprawdzenie, czy oglądamy wspólną listę kupionych.
function isBoughtView() {
  return selectedPerson === "Kupione";
}

// Pobieranie prezentów widocznych w aktualnej zakładce.
function getVisibleGifts() {
  if (isBoughtView()) {
    return gifts.filter(gift => gift.purchased);
  }

  return gifts.filter(gift =>
    !gift.purchased && gift.recipient === selectedPerson
  );
}

// Rysowanie zakładek osób.
function renderTabs() {
  personTabs.querySelectorAll(".tab").forEach(button => {
    const active = button.dataset.person === selectedPerson;
    button.classList.toggle("active", active);
  });

  boughtTab.classList.toggle("active", isBoughtView());

  const boughtCount = gifts.filter(gift => gift.purchased).length;
  $("#boughtCount").textContent = boughtCount;
}

// Wyświetlanie listy.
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

  // Formularz dodawania jest widoczny tylko na listach osób.
  addForm.hidden = boughtView;

  // Licznik.
  $("#giftCount").textContent =
    `${visible.length} ${visible.length === 1 ? "prezent" : "prezentów"}`;

  // Liczba prezentów w zakładce Kupione.
  $("#boughtCount").textContent =
    gifts.filter(gift => gift.purchased).length;

  // Wyświetlanie prezentów.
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

  // Pusta lista.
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

// Pobieranie danych z Supabase.
async function refreshGifts() {
  if (!db || isRefreshing || !navigator.onLine) return;

  isRefreshing = true;

  try {
    const { data, error } = await db
      .from("christmas_gifts")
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

// Dodawanie prezentu do listy wybranej osoby.
async function addGift(name) {
  const { error } = await db
    .from("christmas_gifts")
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

// Oznaczanie prezentu jako kupiony lub przywracanie.
async function updateGift(id, purchased) {
  const { error } = await db
    .from("christmas_gifts")
    .update({ purchased })
    .eq("id", id);

  if (error) {
    console.error(error);
    showToast("Nie udało się zmienić statusu prezentu.");
    return;
  }

  await refreshGifts();
}

// Usuwanie pojedynczego prezentu.
async function deleteGift(id) {
  const gift = gifts.find(item => String(item.id) === String(id));

  if (!gift) return;

  const confirmed = confirm(
    `Czy na pewno usunąć prezent „${gift.name}”?`
  );

  if (!confirmed) return;

  const { error } = await db
    .from("christmas_gifts")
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

// Wybór osoby.
personTabs.addEventListener("click", event => {
  const button = event.target.closest("button[data-person]");

  if (!button) return;

  selectedPerson = button.dataset.person;

  statusEl.textContent = "";

  render();
});

// Wybór wspólnej listy kupionych.
boughtTab.addEventListener("click", () => {
  selectedPerson = "Kupione";

  statusEl.textContent = "";

  render();
});

// Dodawanie prezentu.
addForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!db || isBoughtView()) return;

  const name = giftInput.value.trim();

  if (!name) return;

  await addGift(name);
});

// Obsługa przycisków przy prezentach.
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

  if (action === "buy") {
    await updateGift(gift.id, true);
  }

  if (action === "restore") {
    await updateGift(gift.id, false);
  }

  if (action === "delete") {
    await deleteGift(gift.id);
  }

  button.disabled = false;
});

// Aktualizacje na żywo na wszystkich urządzeniach.
function subscribe() {
  if (channel) {
    db.removeChannel(channel);
  }

  channel = db
    .channel("christmas-gifts-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "christmas_gifts"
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

// Uruchomienie aplikacji.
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

// Rejestracja aplikacji PWA.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.warn("Service Worker:", error));
  });
}
