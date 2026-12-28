/* The install prompt is browser-dependent; menu instructions remain available. */
(() => {
  const button = document.getElementById('install');
  let promptEvent = null;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!standalone()) { button.hidden = false; button.textContent = '앱 설치'; }
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; button.hidden = false; });
  window.addEventListener('appinstalled', () => { promptEvent = null; button.hidden = true; });
  button.addEventListener('click', async () => {
    if (promptEvent) {
      try { await promptEvent.prompt(); const result = await promptEvent.userChoice; if (result.outcome === 'accepted') button.hidden = true; }
      finally { promptEvent = null; }
    } else {
      alert('갤럭시에서 Chrome 또는 삼성 인터넷으로 이 사이트를 여세요. 브라우저 메뉴(⋮ 또는 ☰)에서 앱 설치 또는 홈 화면에 추가를 선택하세요. 메뉴 이름은 브라우저 버전에 따라 다릅니다.');
    }
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/workspace/sw.js', {scope:'/workspace/'}).catch(() => {});
})();
