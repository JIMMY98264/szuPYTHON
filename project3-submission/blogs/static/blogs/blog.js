const root = document.documentElement;
document.querySelector('#theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('site-theme', root.dataset.theme); } catch {}
});
const search = document.querySelector('.search input[type=search]');
if (search) {
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && event.target !== search) {
      event.preventDefault();
      search.focus();
    }
  });
  search.addEventListener('search', () => {
    if (!search.value && location.search) search.form.requestSubmit();
  });
}
