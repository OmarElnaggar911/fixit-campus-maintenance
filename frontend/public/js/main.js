// Entry point: event handlers.  Pattern:  event -> change state -> render()
import { state, setState } from './state.js';
import { api } from './api.js';
import { render } from './render.js';

function say(text, type) {
  setState({ message: { text, type } });
}

// Load requests from the server using the current filters, then redraw
async function loadRequests() {
  try {
    setState({ requests: await api.list(state.filters) });
  } catch (err) {
    say('Could not load requests: ' + err.message, 'error');
  }
  render();
}

// ---- J1: browse / filter ----
document.getElementById('filter-form').addEventListener('submit', (event) => {
  event.preventDefault();
  setState({
    filters: {
      search: document.getElementById('f-search').value.trim(),
      status: document.getElementById('f-status').value,
      category: document.getElementById('f-category').value,
    },
  });
  say('', '');
  loadRequests();
});

document.getElementById('filter-reset').addEventListener('click', () => {
  document.getElementById('filter-form').reset();
  setState({ filters: { search: '', status: '', category: '' } });
  say('', '');
  loadRequests();
});

// ---- J2: submit a new request ----
document.getElementById('new-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));      // {title:..., description:..., ...}
  try {
    await api.create(data);                                  // POST /api/requests
    form.reset();
    say('Request submitted successfully.', 'success');
  } catch (err) {
    say('Could not submit: ' + err.message, 'error');        // shows server validation errors
  }
  await loadRequests();
});

// ---- Staff sign in / out ----
document.getElementById('staff-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const key = document.getElementById('staff-key').value.trim();
  if (!key) return say('Enter the staff key first.', 'error'), render();
  sessionStorage.setItem('staffKey', key);
  setState({ staffKey: key });
  document.getElementById('staff-key').value = '';
  say('Staff mode on. The server checks the key on every change.', 'success');
  render();
});

document.getElementById('staff-logout').addEventListener('click', () => {
  sessionStorage.removeItem('staffKey');
  setState({ staffKey: '' });
  say('Signed out.', 'success');
  render();
});

// ---- J3: staff actions (one listener for all cards = event delegation) ----
document.getElementById('request-list').addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const card = button.closest('.card');
  const id = card.dataset.id;
  const note = card.querySelector('.note-input').value.trim();
  try {
    if (button.classList.contains('btn-progress')) {
      await api.changeStatus(id, { status: 'in_progress', staff_note: note }, state.staffKey);
      say('Request is now in progress.', 'success');
    } else if (button.classList.contains('btn-resolve')) {
      await api.changeStatus(id, { status: 'resolved', staff_note: note }, state.staffKey);
      say('Request marked as resolved.', 'success');
    } else if (button.classList.contains('btn-delete')) {
      if (!window.confirm('Delete this request permanently?')) return;
      await api.remove(id, state.staffKey);
      say('Request deleted.', 'success');
    }
  } catch (err) {
    say(err.message, 'error');
  }
  await loadRequests();
});

loadRequests();                                              // first load when the page opens
