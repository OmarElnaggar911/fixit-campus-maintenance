// Draws the screen from the state. Uses textContent (never innerHTML) so user text can't run as code (XSS protection).
import { state } from './state.js';

const LABELS = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' };

export function render() {
  renderMessage();
  renderStaff();
  renderList();
}

function renderMessage() {
  const el = document.getElementById('message');
  el.textContent = state.message.text;
  el.className = 'message ' + state.message.type;
}

function renderStaff() {
  const signedIn = state.staffKey !== '';
  document.getElementById('staff-key').hidden = signedIn;
  document.querySelector('label[for="staff-key"]').hidden = signedIn;
  document.getElementById('staff-login').hidden = signedIn;
  document.getElementById('staff-logout').hidden = !signedIn;
  document.getElementById('staff-status').textContent = signedIn ? 'Staff mode' : '';
}

function renderList() {
  const list = document.getElementById('request-list');
  const template = document.getElementById('request-template');
  list.replaceChildren();                                   // clear old cards

  document.getElementById('count').textContent = `${state.requests.length} request(s) found`;

  state.requests.forEach((r) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = r.id;
    card.querySelector('.card-title').textContent = r.title;
    const badge = card.querySelector('.status');
    badge.textContent = LABELS[r.status];
    badge.classList.add(r.status);
    card.querySelector('.meta').textContent =
      `${r.category} | ${r.location} | priority: ${r.priority} | by ${r.reporter_name} | ${new Date(r.created_at).toLocaleDateString()}`;
    card.querySelector('.desc').textContent = r.description;

    if (r.staff_note) {
      const note = card.querySelector('.note');
      note.textContent = 'Staff note: ' + r.staff_note;
      note.hidden = false;
    }

    // Staff buttons appear only in staff mode, and only the buttons that make sense for this status
    if (state.staffKey) {
      card.querySelector('.actions').hidden = false;
      card.querySelector('.btn-progress').hidden = r.status !== 'open';
      card.querySelector('.btn-resolve').hidden = r.status !== 'in_progress';
      card.querySelector('.note-input').hidden = r.status === 'resolved';
      card.querySelector('.note-input').closest('label').hidden = r.status === 'resolved';
    }
    list.appendChild(card);
  });
}
