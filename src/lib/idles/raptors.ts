import type { IdleRig } from './types';

export const raptors: Record<string, IdleRig> = {
  // Reach down with the bill, rock back, then give the feathered wrist a shake.
  austroraptor: {
    period: 9.2,
    parts: [
      {
        name: 'bill', pivot: [105, 51],
        outline: [81, 51, 123, 51, 123, 2, 2, 2, 2, 69, 70, 69],
        angle: [0, 1, 1.5, 0, -2, -6, -6.5, -2, 3, 3, 1, 0, 0, -1, 0, 0],
      },
      {
        name: 'wrist', pivot: [116, 94],
        outline: [95, 94, 132, 94, 133, 134, 94, 134],
        angle: [0, -3, 0, 2, 4, 9, 10, 1, -6, -2, 0, -9, 6, -4, 1, 0],
        overlap: 3,
      },
      {
        name: 'tail', pivot: [213, 57],
        outline: [213, 26, 213, 80, 360, 80, 360, 26],
        angle: [0, -1, 0, 1, -1, -3, -4, -2, 1, 2, 1, 0, -1, -1, -0.5, 0],
      },
    ],
  },

  // Two short calls followed by a slow scoop of the long near-side claws.
  beipiosaurus: {
    period: 7.9,
    parts: [
      {
        name: 'head', pivot: [116, 47],
        outline: [99, 47, 137, 47, 137, 0, 63, 0, 63, 46],
        angle: [0, -2, 4, 2, 5, 3, 1, -3, -6, -6, -1, 1, 0, 0, -1, 0],
      },
      {
        name: 'bill', parent: 'head', pivot: [95, 29],
        outline: [93, 25, 99, 34, 97, 45, 73, 45, 81, 33, 87, 29],
        angle: [11, 10, -5, 10, -7, 4, 11, 12, 13, 10, 9, 11, 10, 11, 11, 11],
        overlap: 1.5,
      },
      {
        name: 'scoopingClaws', pivot: [117, 109],
        outline: [107, 102, 125, 115, 115, 128, 112, 137, 115, 160, 65, 160, 65, 104],
        angle: [0, 0, 1, 4, 2, 1, 0, 3, 10, 17, 13, 3, 0, 1, 1, 0],
        overlap: 2,
      },
      {
        name: 'tail', pivot: [212, 116],
        outline: [212, 93, 212, 136, 338, 136, 338, 93],
        angle: [0, 2, 3, 2, 0, -2, -2, -1, -3, -4, 0, 3, 4, 3, 1, 0],
      },
    ],
  },

  // A slight double nod of the crest. The hands swing apart, then tuck in.
  dilophosaurus: {
    period: 8.4,
    parts: [
      {
        name: 'crest', pivot: [94, 64],
        outline: [99, 42, 89, 86, 7, 86, 7, 16, 99, 16],
        angle: [0, 0, 3, 4, 3, -4, 1, -3.5, 2, 2, 1, 0, 0, -0.5, 0, 0],
      },
      {
        name: 'nearWrist', pivot: [143, 112],
        outline: [131, 103, 152, 112, 151, 144, 120, 144, 120, 118],
        angle: [0, -4, -6, -3, 0, 5, 9, 11, 4, -3, -5, 0, 0, -2, -1, 0],
        overlap: 2,
      },
      {
        name: 'farWrist', pivot: [117, 102],
        outline: [105, 99, 129, 105, 120, 118, 120, 144, 95, 144],
        angle: [0, 1, 3, 4, 3, 10, 9, 15, 10, 1, -1, 0, 0, 2, 1, 0],
        overlap: 2,
      },
      {
        name: 'tail', pivot: [235, 73],
        outline: [235, 47, 235, 95, 355, 95, 355, 47],
        angle: [0, 2, 3, 2, -1, -3, -2, -4, -2, 2, 2, 1, -1, -2, -2, -1],
      },
    ],
  },

  // Keep the gaze level on a long neck extension, then glance down sharply.
  gallimimus: {
    period: 6.9,
    parts: [
      {
        name: 'neck', pivot: [85, 70],
        outline: [68, 77, 102, 63, 102, 2, 52, 2, 52, 77],
        angle: [0, -4, -8, -9, -8, -3, 3, 4, 2, 1, 0, 0, -1, 0, 0, 0],
      },
      {
        name: 'head', pivot: [86, 31], parent: 'neck',
        outline: [66, 31, 98, 31, 98, 3, 53, 3, 53, 31],
        angle: [0, 4, 8, 9, 8, 4, -1, -3, -4, -1, 0, -12, -10, 2, 0, 0],
      },
      {
        name: 'arm', pivot: [122, 113],
        outline: [112, 113, 128, 113, 128, 146, 111, 146],
        angle: [0, 3, 7, 8, 6, 1, -1, 1, 3, 2, 1, 5, 15, 4, 0, 0],
        overlap: 2,
      },
      {
        name: 'tail', pivot: [208, 90],
        outline: [208, 61, 208, 112, 351, 112, 351, 61],
        angle: [0, 0, 1, 2, 3, 1.5, 0, -2, -3, -2, 0, 1, 1, 0, -1, -1],
      },
    ],
  },

  // Raise the snout to display the throat, then reach with the far hand.
  herrerasaurus: {
    period: 8.1,
    parts: [
      {
        name: 'head', pivot: [86, 69],
        outline: [91, 49, 81, 90, 81, 102, 0, 102, 0, 22, 91, 22],
        angle: [0, 2, 6, 8, 7, 7, 6, 4, 0, -3, -4, -4, 0, 1, 0, 0],
      },
      {
        name: 'throat', pivot: [59, 72], parent: 'head',
        outline: [43, 65, 75, 80, 77, 98, 43, 98],
        angle: [0, 1, 4, 9, 4, 10, 3, 5, 0, -2, -3, 0, 0, 0, 0, 0],
        overlap: 2.5,
      },
      {
        name: 'arm', pivot: [105, 103],
        outline: [94, 102, 116, 104, 114, 128, 119, 148, 89, 148],
        angle: [0, 1, 4, 4, 2, 1, 0, 0, 2, 7, 15, 17, 7, -1, -2, 0],
        overlap: 3,
      },
      {
        name: 'tail', pivot: [210, 98],
        outline: [210, 43, 210, 115, 359, 115, 359, 43],
        angle: [0, 0, 1, 3, 3, 2, 1, 0, -1, -3, -3, -4, -3, -1, 1, 1],
      },
    ],
  },

  // Open the two feather fans in sequence before the head settles.
  omniraptor: {
    period: 7.5,
    parts: [
      {
        name: 'head', pivot: [96, 43],
        outline: [72, 43, 115, 43, 115, 0, 32, 0, 32, 43],
        angle: [0, -1, -4, -5, 1, 4, 5, 3, -1, -2, -1, 0, 0, 2, 0, 0],
      },
      {
        name: 'farFan', pivot: [88, 102],
        outline: [79, 92, 97, 110, 93, 116, 88, 128, 82, 136, 53, 136, 53, 92],
        angle: [0, 1, -2, 3, 13, 18, 9, 12, 2, 0, -1, 0, 0, 1, 0, 0],
        overlap: 2,
      },
      {
        name: 'nearFan', pivot: [110, 113],
        outline: [102, 103, 123, 121, 121, 134, 115, 143, 88, 143, 89, 128, 93, 116],
        angle: [0, 0, 1, -1, 0, 8, 13, 6, 9, 1, -2, 1, 0, 0, 0, 0],
        overlap: 2,
      },
      {
        name: 'tail', pivot: [208, 98],
        outline: [208, 49, 208, 120, 357, 120, 357, 49],
        angle: [0, 0, -1, -2, -1, 2, 3, 2, 0, -1, -2, -3, -2, 0, 1, 1],
      },
    ],
  },

  // A slow lift of the long plume travels outward, then the heavy tip trails down.
  oviraptor: {
    period: 9.3,
    parts: [
      {
        name: 'head', pivot: [69, 47],
        outline: [40, 48, 90, 46, 90, 0, 8, 0, 8, 48],
        angle: [0, 0, 1, -1, -4, -4, 0, 2, 1, 0, 0, 1, 2, 0, -1, 0],
      },
      {
        name: 'breastPlumes', pivot: [64, 101],
        outline: [51, 99, 73, 103, 73, 134, 51, 134],
        angle: [0, 2, 1, 3, 5, 2, -3, -1, 2, 0, 0, 2, 0, -2, -1, 0],
        overlap: 3,
      },
      {
        name: 'tail', pivot: [204, 65],
        outline: [204, 29, 204, 166, 358, 166, 358, 29],
        angle: [0, -1, -3, -5, -6, -5, -4, -2, 1, 2, 2, 1, 0, 0, 0, 0],
      },
      {
        name: 'tip', pivot: [277, 72], parent: 'tail',
        outline: [299, 39, 254, 105, 254, 163, 357, 163, 357, 39],
        angle: [0, 1, 2, 2, 0, -1, -3, -3, -1, 1, 3, 3, 1, 0, -1, 0],
      },
    ],
  },

  // Two wary head darts with the second drawing in the right wrist.
  troodon: {
    period: 5.7,
    parts: [
      {
        name: 'head', pivot: [273, 54],
        outline: [253, 54, 295, 54, 295, 7, 232, 7, 232, 54],
        angle: [0, 0, 8, 8, 5, 4, 4, -6, -6, -3, 0, 0, 0, 0, 1, 0],
      },
      {
        name: 'arm', pivot: [261, 109],
        outline: [253, 109, 277, 109, 277, 151, 250, 151],
        angle: [0, 0, 1, 3, 1, -1, 0, 4, 13, 11, 4, -2, 0, 1, 0, 0],
      },
      {
        name: 'tail', pivot: [156, 94],
        outline: [156, 75, 156, 130, 5, 130, 5, 75],
        angle: [0, -1, -1, -2, -1, 0, 1, 2, 3, 2, 1, 0, -1, 0, 0, 0],
      },
      {
        name: 'tip', pivot: [78, 106], parent: 'tail',
        outline: [78, 86, 78, 128, 6, 128, 6, 86],
        angle: [0, 1, 0, 0, -2, -2, -1, 0, 1, 3, 2, 0, -1, -1, 0, 0],
        overlap: 2,
      },
    ],
  },
};
