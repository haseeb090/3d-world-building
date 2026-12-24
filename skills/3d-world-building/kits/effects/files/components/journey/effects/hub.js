// What the effects kit's three parts hand each other. Plain values, set and read on every
// picture, never through React.
export const hub = {
  overlay: null, // the page's pictures, a scene of their own drawn over the world (world/Pictures.js)
  leave: null, // the change of page under way: { by, toward, journey } (passage/Passage.js)
  aim: null, // where a leave's `toward` lies on screen, [x, y] in px, or null when off it (world/Overlay.js)
}
