// Ajouté à la fin de chaque jeu par rassembler.sh. Il fait deux choses :
// ouvrir le jeu au bon endroit (#defi, #rallye…) et transmettre le record à la salle.
{
  const vers = location.hash.slice(1);
  const rang = { rallye: 0, ciel: 1, bataille: 2 }[vers];
  if (rang !== undefined) document.querySelectorAll('#jeux button')[rang]?.click();
  if (vers === 'defi') (document.getElementById('btnDaily') || document.getElementById('defi'))?.click();

  const jeu = location.pathname.split('/').slice(-2)[0];
  const record = () => {
    try {
      if (jeu === 'phare') return JSON.parse(localStorage.getItem('phare.v1'))?.best || 0;
      if (jeu === 'luciole') return Number(localStorage.getItem('luciole-best')) || 0;
    } catch { /* stockage indisponible */ }
    return 0;
  };
  if (parent !== window) setInterval(() => parent.postMessage({ salle: jeu, record: record() }, '*'), 1500);
}
