export function clubIntro(label,title,intro,link='') {
  return `<div class="club-intro">
    <div class="club-label">SJ-ARC　 /　 ${label}</div>
    <h1>${title}<span>.</span></h1>
    <p>${intro}</p>
    ${link}
  </div>`;
}
