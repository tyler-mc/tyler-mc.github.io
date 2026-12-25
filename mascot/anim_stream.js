/* The sprout in the wind (the Wake Up game's dash, surf and wall jump): stem and leaf blown back behind him as one sprite, 3 flutter frames. compose() draws
   LEAF_STREAM[look.ls-1] in place of the stem and the upright leaf when look.ls is 1..3, at the frame's leafAt (else its tip); authored for travel to the RIGHT, so the
   leaf trails left; flip mirrors it with the body. rows are stamped with their top-left at (tip.x+ox, tip.y+oy-hat lift); the stem's last pixel sits on the cap.
   Flutter (game/abilities.js): 1 2 3 2 at 4 game steps each on the board, 1 2 3 faster in the dash and the wall jump. Reduced motion: no ls (the upright leaf). */
export const LEAF_STREAM=[
  {ox:-9,oy:-4,rows:[
    "...hhhhh....",
    ".hhTTTTTh...",
    "hTTTnnnnTn..",
    ".hhhhhhh.nn.",
    "..........nn"]},
  {ox:-9,oy:-5,rows:[
    ".hhh........",
    "hTTThhhh....",
    ".hTTTTTTh...",
    "..hhnnnnTn..",
    "....hhhh.nn.",
    "..........nn"]},
  {ox:-9,oy:-4,rows:[
    ".....hhhh...",
    "...hhTTTTnn.",
    ".hhTTnnnh.nn",
    "hTTnhhhh..nn",
    ".hhh........"]},
];
