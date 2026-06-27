export const APPEARANCE_CLOSE_EVENT = 'appearance:close';

export function closeAppearanceMenus() {
  document.dispatchEvent(new CustomEvent(APPEARANCE_CLOSE_EVENT));
}
