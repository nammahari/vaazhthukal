import { actions } from './actions.js';

const card = document.querySelector('.table .card');

actions(document.querySelector('.table'), () => card)();
history.replaceState(null, '', location.pathname);
