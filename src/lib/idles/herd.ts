import type { IdleRig } from './types';

// Each silhouette has a different balance point. The feet stay on the original
// layer and the smaller joints trail, or counterbalance, the main gesture.
export const herd: Record<string, IdleRig> = {
  diabloceratops: {
    // Lift the tall frill, check the movement and settle the horns.
    period: 8.8,
    parts: [
      {
        name: 'frill', pivot: [157, 92], overlap: 6,
        outline: [151, 53, 151, 80, 126, 110, 112, 134, 31, 145, 31, 0, 151, 0],
        angle: [0, 1, 1, -2, -6.5, -5, -5, -3, 1, 2, 0, 0, -1, 0, 0, 0],
      },
      {
        name: 'tail', pivot: [261, 105],
        outline: [271, 77, 252, 129, 280, 160, 360, 160, 360, 77],
        angle: [0, 3, 1, 0, 3, 6, 4, 1, -5, -6, -2, 0, 0, 0, 0, -2],
      },
      {
        name: 'tip', parent: 'tail', pivot: [298, 123], overlap: 2,
        outline: [301, 102, 293, 144, 360, 151, 360, 96],
        angle: [-1, 0, 6, 0, -2, 2, 5, 4, 0, -6, -8, 0, 2, 0, 0, 0],
      },
    ],
  },
  dryosaurus: {
    // Two alert head checks and a tuck of the near wrist.
    period: 6.8,
    parts: [
      {
        name: 'neck', pivot: [66, 56],
        outline: [51, 59, 81, 53, 98, 0, 21, 0, 21, 57],
        angle: [0, -6, -7, -6, 3, 6, 4, 4, 0, 0, 0, -4, 0, 1, 0, 0],
      },
      {
        name: 'head', parent: 'neck', pivot: [71, 36], overlap: 3,
        outline: [57, 34, 86, 40, 92, 0, 20, 0, 20, 38],
        angle: [0, -3, 3, 2, 0, 5, -2, -1, -3, 0, 0, -4, 0, 0, 1, 0],
      },
      {
        name: 'wrist', pivot: [82, 95], overlap: 1.5,
        outline: [76.5, 94, 86.5, 96.5, 98, 114, 94, 132, 75, 132, 74.7, 108, 74.4, 100, 75.3, 97],
        angle: [0, 1, 0, 0, 2, 3, 1, -18, -9, -14, -3, 0, 1, 0, 0, 0],
      },
      {
        name: 'counterweight', pivot: [195, 98],
        outline: [198, 67, 189, 127, 359, 151, 359, 65],
        angle: [0, 1, 3, 2, 0, -2, -3, -2, -1, 0, 1, 2, 1, 0, 0, 0],
      },
    ],
  },
  hypsilophodon: {
    // Display the plume. The long crest follows the head with a small delayed bob.
    period: 8.2,
    parts: [
      {
        name: 'head', pivot: [55, 88],
        outline: [73, 68, 44, 111, 4, 106, 4, 0, 203, 0, 203, 64],
        angle: [0, 2, 0, -4, -3, -3, 1, -1, 0, 0, 0, 3, 1, 0, 0, 0],
      },
      {
        name: 'crest', parent: 'head', pivot: [40, 57], overlap: 1.5,
        outline: [18, 58, 56, 56, 121, 59, 201, 48, 201, 0, 18, 0],
        angle: [0, 0, 2, 3, 0, -2, -3, 1, -1, 0, 0, -2, 2, 0, -1, 0],
      },
      {
        name: 'plume', pivot: [159, 124], overlap: 5,
        outline: [174, 87, 141, 158, 232, 181, 359, 144, 359, 8, 236, 77],
        angle: [0, 2, 3, 1, -2, -4, -4, -3, -4, -3, 0, 4, 5, 3, 0, 0],
      },
      {
        name: 'fan', parent: 'plume', pivot: [233, 136], overlap: 5,
        outline: [226, 104, 240, 165, 359, 140, 359, 6, 238, 69],
        angle: [1, 0, 1, 3, 2, -1, -3, 0, -2, -3, -2, 0, 4, 3, 0, -1],
      },
    ],
  },
  kentrosaurus: {
    // A measured forward dip followed by a much quicker warning twitch of the spines.
    period: 9.4,
    parts: [
      {
        name: 'neck', pivot: [68, 102],
        outline: [72, 72, 68, 126, 0, 128, 0, 72],
        angle: [0, 1, 4, 8, 9, 7, 6, 4, 1, -2, -3, -2, -2, -1, 1, 1, 0, 0],
      },
      {
        name: 'spiked tail', pivot: [253, 112], overlap: 5,
        outline: [280, 94, 227, 136, 274, 166, 360, 155, 360, 60, 320, 78],
        angle: [0, -1, -2, -4, -3, -2, -3, -2, -1, 1, -7, -5, 2, -3, 1, 3, 1, 0],
      },
    ],
  },
  maiasaura: {
    // Slow browsing, then lift the beak with the tail dropping behind the hips.
    period: 11.6,
    parts: [
      {
        name: 'neck', pivot: [72, 84], overlap: 6,
        outline: [83, 52, 60, 113, 0, 122, 0, 43],
        angle: [0, 0, 3, 7, 10, 10, 8, 9, 6, 1, -3, -6, -6, -5, -1, 0],
      },
      {
        name: 'beak', parent: 'neck', pivot: [50, 82],
        outline: [51, 51, 49, 106, 0, 107, 0, 51],
        angle: [0, -1, 0, 2, 4, 0, 2, -2, 1, 3, 1, -1, 2, 0, -1, 0],
      },
      {
        name: 'tail', pivot: [208, 47], overlap: 5,
        outline: [198, 7, 217, 87, 360, 105, 360, 5],
        angle: [0, -1, -1, -2, -3, -3, -2, -1, -1, 0, 1, 3, 4, 3, 1, 0],
      },
      {
        name: 'tip', parent: 'tail', pivot: [284, 47], overlap: 3,
        outline: [287, 21, 280, 78, 360, 105, 360, 12],
        angle: [1, 0, 0, -1, -2, -1, -1, 1, -2, 0, 0, 1, 3, 1, 3, 2],
      },
    ],
  },
  pachycephalosaurus: {
    // Brace, lower the dome twice and bring the head back up.
    period: 7.6,
    parts: [
      {
        name: 'dome', pivot: [92, 57], overlap: 7,
        outline: [98, 22, 93, 93, 73, 107, 0, 110, 0, 0, 101, 0],
        angle: [0, -2, -4, -3, 3, 10, 8, 5, 9, 6, -2, -4, 0, 1, 0, 0],
      },
      {
        name: 'tail', pivot: [249, 95],
        outline: [260, 59, 238, 129, 359, 161, 359, 64],
        angle: [0, 2, 3, 3, 1, -4, -6, -3, -4, -4, 0, 5, 4, 2, 0, 0],
      },
      {
        name: 'tip', parent: 'tail', pivot: [291, 97], overlap: 3,
        outline: [293, 75, 289, 121, 359, 154, 359, 72],
        angle: [0, 1, 1, 2, 4, 2, -4, -6, -2, -4, -2, 3, 5, 2, 1, 0],
      },
    ],
  },
  stegosaurus: {
    // A slow, two-stage lift of the thagomizer while the short neck reaches down.
    period: 10.8,
    parts: [
      {
        name: 'head', pivot: [49, 108],
        outline: [49, 80, 49, 136, 0, 136, 0, 80],
        angle: [0, 4, 8, 10, 8, 10, 8, 3, -2, -4, -3, -2, -3, 1, 0, 0],
      },
      {
        name: 'jaw', parent: 'head', pivot: [37, 111], overlap: 1.2,
        outline: [13, 113, 18, 113, 22, 111, 31, 109, 39, 107, 40, 121, 16, 125],
        angle: [0, 0, 2, 8, 1, 8, 2, 8, 2, 6, 0, 0, 0, 0, 0, 0],
      },
      {
        name: 'tail', pivot: [261, 107],
        outline: [264, 64, 256, 136, 360, 144, 360, 37],
        angle: [0, 1, 0, -3, -6, -8, -8, -6, -7, -5, -1, 2, 4, 3, 1, 0],
      },
      {
        name: 'thagomizer', parent: 'tail', pivot: [288, 105], overlap: 3,
        outline: [282, 81, 296, 136, 360, 141, 360, 38, 290, 54],
        angle: [1, 0, 2, 1, -1, -3, -6, -5, -2, -4, -2, 1, 3, 4, 1, 0],
      },
    ],
  },
  triceratops: {
    // The heavy brow horns sweep low and pause before the frill rocks back.
    period: 10.2,
    parts: [
      {
        name: 'horns', pivot: [152, 84], overlap: 7,
        outline: [166, 49, 125, 119, 78, 145, 0, 139, 0, 0, 166, 0],
        angle: [0, 1, 3, 6, 7, 7, 5, 6, 0, -5, -4, -4, -3, -1, 1, 0],
      },
      {
        name: 'tail', pivot: [280, 96],
        outline: [303, 71, 260, 126, 358, 165, 359, 70],
        angle: [0, 1, -1, -3, -2, 1, -2, -4, -1, 3, 4, 2, 0, 0, -1, 0],
      },
      {
        name: 'tip', parent: 'tail', pivot: [312, 117], overlap: 2,
        outline: [325, 92, 299, 141, 359, 165, 359, 90],
        angle: [0, 0, 2, -1, -3, -1, 2, -1, -4, -1, 2, 4, 2, 1, 0, 0],
      },
    ],
  },
};
