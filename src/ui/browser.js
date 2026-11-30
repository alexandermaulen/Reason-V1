export function renderBrowser() {
  return `<div class="panel-heading"><div><span class="eyebrow">LIBRARY</span><h2>Browser</h2></div><button class="icon-button" aria-label="Cerrar Browser" title="Browser">×</button></div>
    <div class="browser-search"><span>⌕</span><input type="search" placeholder="Search devices, patches..." aria-label="Buscar en Browser"></div>
    <div class="browser-tree">
      <button class="tree-item is-selected"><span>▾</span> All Instruments</button>
      <button class="tree-item"><span>▸</span> Synthesizers</button>
      <button class="tree-item"><span>▸</span> Samplers</button>
      <button class="tree-item"><span>▸</span> Drums &amp; Players</button>
      <button class="tree-item"><span>▸</span> Effects</button>
      <button class="tree-item"><span>▸</span> Utilities</button>
      <div class="tree-divider"></div>
      <button class="tree-item"><span>▸</span> Favorites</button>
      <button class="tree-item"><span>▸</span> My Computer</button>
    </div>
    <div class="browser-footer">REASON FACTORY · LOCAL LIBRARY</div>`;
}