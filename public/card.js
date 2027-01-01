import { actions, top } from './actions.js';

export const paint = actions(document.querySelector('.table'), top);

history.replaceState(null, '', location.pathname);
paint();
