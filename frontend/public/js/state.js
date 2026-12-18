// The ONE place where the application's data lives (explicit state).
export const state = {
  requests: [],                                         // list shown on screen
  filters: { search: '', status: '', category: '' },   // current filter values
  staffKey: sessionStorage.getItem('staffKey') || '',  // empty = not signed in
  message: { text: '', type: '' },                      // feedback shown to the user
};

// Update the state; callers then call render() so the screen matches the state.
export function setState(changes) {
  Object.assign(state, changes);
}
