// Things the page shares between its scripts, and a few browser extras the game uses.
interface Window {
  RB3D?: { draw(o: any): boolean };
  RB_ROOM_PHOTO: string;                 // casino photo behind the table (set in menu.ts)
  rbMenuTable: (on: boolean) => void;    // old picture menu (menu.ts)
  __spcam: any;                          // single-player camera numbers, for checking
  __ev: (code: string) => any;           // test hook (only in local test copies)
  webkitAudioContext: typeof AudioContext;
  firebase: any;
}
// The game writes numbers straight into attributes; browsers turn them into text.
interface Element { setAttribute(qualifiedName: string, value: string | number): void; }
// Elements the game finds by id are often inputs, buttons, images or SVG paths; it reads those properties directly.
interface HTMLElement {
  value?: any; checked?: boolean; disabled?: boolean; src?: string; select?(): void;
  getTotalLength?(): number; getPointAtLength?(d: number): DOMPoint; ownerSVGElement?: SVGSVGElement;
  // the game's own notes on elements
  _bead?: any; _rd?: any; _lb?: any; _key?: any;
}
