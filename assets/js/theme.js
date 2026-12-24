// Runs before the page draws, so there is no flash of the other theme.
try { var t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
