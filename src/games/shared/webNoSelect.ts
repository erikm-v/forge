import { Platform } from 'react-native';

let installed = false;

/**
 * On web, mouse-dragging inside games used to start a text selection or a native
 * image/SVG drag, which stole the pointer mid-drag. Disable both app-wide
 * (inputs stay selectable).
 */
export function installWebNoSelect() {
  if (installed || Platform.OS !== 'web' || typeof document === 'undefined') return;
  installed = true;
  const style = document.createElement('style');
  style.setAttribute('data-forge', 'no-select');
  style.textContent = `
    html, body, #root, #root * {
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    input, textarea, [contenteditable="true"] {
      -webkit-user-select: text !important;
      user-select: text !important;
    }
    svg, img { -webkit-user-drag: none; user-drag: none; }
    [data-forge-scene] { touch-action: none; cursor: grab; }
    [data-forge-scene]:active { cursor: grabbing; }
  `;
  document.head.appendChild(style);
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
  });
}
