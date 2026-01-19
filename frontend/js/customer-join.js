// js/customer.js
import { api } from "./api.js";

const urlParams = new URLSearchParams(window.location.search);
const queueIdFromUrl = urlParams.get("queueId");

// Backend may return isOpen in different formats (boolean, 0/1, "true"/"false").
function normalizeIsOpen(val) {
  if (val === true) return true;
  if (val === false) return false;
  if (val === 1 || val === "1") return true;
  if (val === 0 || val === "0") return false;
  if (typeof val === "string") {
    const v = val.trim().toLowerCase();
    if (v === "true") return true;
    if (v === "false") return false;
  }
  // Unknown -> treat as open (server should be source of truth)
  return true;
}

function getActiveQueueId() {
  // NEVER silently default to queueId=1. If queueId is missing,
  // users can accidentally join the wrong queue (and it looks like
  // "Close queue" doesn't work).
  const fromUrl = Number(queueIdFromUrl);
  if (Number.isFinite(fromUrl) && fromUrl > 0) return fromUrl;

  const fromStorage = Number(localStorage.getItem("queueId"));
  if (Number.isFinite(fromStorage) && fromStorage > 0) return fromStorage;

  return null;
}

const form = document.querySelector("#join-form");
if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const name = formData.get("name");
    const partySize = Number(formData.get("party")) || 1;
    const contact = formData.get("contact");

    // First validate party size
    if (partySize > 6) {
      alert("Party size limit: 6");
      return; // ⛔ STOP — do NOT create ticket
    }

    // Check queue open state before attempting to join
    try {
      const queueId = getActiveQueueId();
      if (!queueId) {
        const msg = window.QueueLeafI18n && window.QueueLeafI18n.t
          ? window.QueueLeafI18n.t('missing_queue_id')
          : 'Missing queue ID. Please scan the correct QR code again.';
        alert(msg);
        return;
      }
      const queues = await api('/queues');
      const q = Array.isArray(queues) ? queues.find(x => x.id === Number(queueId)) : null;
      if (!q) {
        const msg = window.QueueLeafI18n && window.QueueLeafI18n.t
          ? window.QueueLeafI18n.t('queue_not_found')
          : 'Queue not found. Please scan the correct QR code again.';
        alert(msg);
        return;
      }

      if (normalizeIsOpen(q.isOpen) === false) {
        const msg = window.QueueLeafI18n && window.QueueLeafI18n.t ? window.QueueLeafI18n.t('queue_closed_join') : 'This queue is currently closed. You cannot join.';
        alert(msg);
        return;
      }
    } catch (err) {
      // If the check fails (network), we proceed and let server validate, but do not block UX silently
      console.warn('Failed to check queue open state:', err);
    }

    try {
      document.querySelector("#join-btn").disabled = true;

      const data = await api("/tickets", {
        method: "POST",
        body: JSON.stringify({
          queueId: getActiveQueueId(),
          name,
          partySize,
          contactType: contact ? "sms" : null,
          contactValue: contact || null,
        }),
      });

      // Save IDs so status.html can access them later
      localStorage.setItem("ticketId", data.ticket.id);
      // persist last known queue id
      const activeQueueId = getActiveQueueId();
      if (activeQueueId) localStorage.setItem("queueId", String(activeQueueId));

      // Redirect to status page
      window.location.href = "status.html";
    } catch (err) {
      alert("Failed to join queue: " + err.message);
    } finally {
      document.querySelector("#join-btn").disabled = false;
    }
  });
}
/* ============================
   PRIVACY MODAL (JOIN QUEUE)
   ============================ */

const privacyModal = document.getElementById("privacy-modal");
const privacyBtn = document.getElementById("privacy-btn");
const privacyAccept = document.getElementById("privacy-accept");
const joinForm = document.getElementById("join-form");

// Always show modal on page load
if (privacyModal) {
  privacyModal.classList.remove("hidden");
}

// On load: check whether the queue is open and disable join if closed
(async function checkQueueOpen() {
  try {
    const activeQueueId = getActiveQueueId();
    if (!activeQueueId) {
      // disable join and show a helpful message
      const joinBtn = document.querySelector('#join-btn');
      if (joinBtn) joinBtn.disabled = true;
      const msg = window.QueueLeafI18n && window.QueueLeafI18n.t
        ? window.QueueLeafI18n.t('missing_queue_id')
        : 'Missing queue ID. Please scan the correct QR code again.';
      const warn = document.createElement('div');
      warn.className = 'text-sm text-red-500 mt-3';
      warn.textContent = msg;
      joinForm?.parentNode?.insertBefore(warn, joinForm.nextSibling);
      return;
    }
    const queues = await api('/queues');
    const q = Array.isArray(queues) ? queues.find(x => x.id === activeQueueId) : null;

    if (!q) {
      const joinBtn = document.querySelector('#join-btn');
      if (joinBtn) joinBtn.disabled = true;
      const msg = window.QueueLeafI18n && window.QueueLeafI18n.t
        ? window.QueueLeafI18n.t('queue_not_found')
        : 'Queue not found. Please scan the correct QR code again.';
      const warn = document.createElement('div');
      warn.className = 'text-sm text-red-500 mt-3';
      warn.textContent = msg;
      joinForm?.parentNode?.insertBefore(warn, joinForm.nextSibling);
      return;
    }

    if (normalizeIsOpen(q.isOpen) === false) {
      const joinBtn = document.querySelector('#join-btn');
      if (joinBtn) joinBtn.disabled = true;
      const msg = window.QueueLeafI18n && window.QueueLeafI18n.t ? window.QueueLeafI18n.t('queue_closed_join') : 'This queue is currently closed. You cannot join.';
      const warn = document.createElement('div');
      warn.className = 'text-sm text-red-500 mt-3';
      warn.textContent = msg;
      // insert warning after the form
      joinForm?.parentNode?.insertBefore(warn, joinForm.nextSibling);
    }
  } catch (err) {
    // ignore — allow user to attempt join, server will validate
    console.warn('Failed to check queue open state on load', err);
  }
})();

// Allow user to reopen modal
privacyBtn?.addEventListener("click", () => {
  privacyModal.classList.remove("hidden");
});

// Accept & enable form
privacyAccept?.addEventListener("click", () => {
  privacyModal.classList.add("hidden");

  // Re-enable form
  joinForm.classList.remove("opacity-30", "pointer-events-none");
});
