(function () {
  try {
    var saved = localStorage.getItem('adi_lp_theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1e1e1e' : '#fafafa');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
