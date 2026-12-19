import type { IdleRig } from './types';

/** Angles are in each joint's local frame. Distal joints follow their parent's motion. */
export const predators: Record<string, IdleRig> = {
  // A double reach. The far hand leads so the interlocking claws clear each other.
  allosaurus: {
    period: 7.6,
    parts: [
      {
        name: 'brow', pivot: [91, 75], overlap: 3,
        outline: [105, 48, 77, 102, 9, 87, 9, 12, 97, 12],
        angle: [0, 1, 2.6, 2.2, -1.8, -5.2, -5.1, -3.9, -4.2, -3.7, -1.1, .9, 1.2, .8, .1, 0],
      },
      {
        name: 'far-hand', pivot: [111, 118], overlap: 2,
        outline: [99, 118, 121, 118, 121, 138, 118.7, 148, 119.4, 151, 122, 153, 122, 161, 96, 161],
        angle: [0, -.7, .4, 1.5, 3, 12, 16, 5, 10, 13, 2, -.4, 1.4, .7, .1, 0],
      },
      {
        name: 'near-hand', pivot: [132, 118], overlap: 2,
        outline: [121, 118, 139.1, 118, 142, 134, 142, 159, 123, 159, 122, 153, 119.4, 151, 118.7, 148, 121, 138],
        angle: [0, -1.1, -1.7, -.5, -3, -1.4, 10.5, 2.5, -2.6, 7.6, -1.1, -4.5, .1, 1.2, .4, 0],
      },
      {
        name: 'counterbalance', pivot: [241, 62], overlap: 2.5,
        outline: [238, 29, 350, 28, 357, 104, 244, 92],
        angle: [0, -.7, -1.3, -1.8, -.6, 1.4, 2.6, 2.3, .6, -.9, -.7, 0],
      },
    ],
  },

  // Baryonyx watches the shallows, then draws a hooked claw back under its snout.
  baryonyx: {
    period: 8.45,
    parts: [
      {
        name: 'snout', pivot: [81, 30], overlap: 4,
        outline: [96, -2, 68, 55, -3, 48, -3, -3],
        angle: [0, .9, .6, -1.5, -4.7, -5, -5.2, -7.2, -7.5, -7.1, -3, .9, 1.6, .8, -.2, 0],
      },
      {
        name: 'far-claw', pivot: [87, 93], overlap: 2.4,
        outline: [73, 91, 99, 95, 96, 143, 62, 150, 59, 112],
        angle: [0, -.3, 0, .5, 2, 3.6, 3, 4.5, 3, 1, -2, -3.2, -1, .2, .1, 0],
      },
      {
        name: 'fishing-claw', pivot: [125, 96], overlap: 3,
        outline: [109, 92, 136, 97, 128, 119, 128, 149, 98, 152, 98, 122],
        angle: [0, -.9, -.7, .2, 2, .9, -.2, 3.5, 10, 11.2, -2.8, -4.4, -3.5, -1.5, .1, 0],
      },
      {
        name: 'tail', pivot: [247, 64], overlap: 3,
        outline: [246, 39, 362, 24, 362, 90, 247, 92],
        angle: [0, .7, 1, .3, -.6, -1.8, -2.3, -2.2, -3, -3.4, -2.8, -.9, 1, 1.2, .5, 0],
      },
    ],
  },

  // The horns dip first, followed by a tuck of the raised foot. The support leg stays planted.
  carnotaurus: {
    period: 6.65,
    parts: [
      {
        name: 'horns', pivot: [94, 72], overlap: 4.5,
        outline: [109, 43, 79, 101, 5, 88, 4, 3, 96, 3],
        angle: [0, .5, 1.3, -.4, -7.8, -9.6, -7, -6.8, -3.9, 1, 2.4, .9, .2, -.2, 0, 0],
      },
      {
        name: 'raised-foot', pivot: [190, 148], overlap: 2.5,
        outline: [166, 138, 202, 150, 203, 184, 156, 187],
        angle: [0, -.8, -2.5, -1, 1, 6, 12.5, 10.5, 6.7, .9, -1.7, .8, 0, 0, .3, .2],
      },
      {
        name: 'tail', pivot: [247, 77], overlap: 3,
        outline: [239, 45, 297, 23, 354, 22, 358, 88, 255, 108],
        angle: [0, 1, 1.4, 1, -.9, -3.6, -4.6, -2.4, -.2, 1.5, 3.6, 3.2, 1.2, -.1, -.6, -.3],
      },
    ],
  },

  // A scent check in two short lifts. This cutout faces right.
  ceratosaurus: {
    period: 7.15,
    parts: [
      {
        name: 'nasal-horn', pivot: [282, 67], overlap: 3,
        outline: [271, 40, 292, 92, 356, 77, 357, 6, 271, 6],
        angle: [0, 1, 1.3, -.1, -4.7, -2.8, -5.9, -4.9, -4, -3.4, -.8, 2.9, 2.2, 1.4, .6, .1],
      },
      {
        name: 'wrist', pivot: [275, 102], overlap: 1.6,
        outline: [270, 102, 288, 102, 286, 128, 261, 128, 264, 114, 270, 110],
        angle: [0, .4, 1.9, -2, -7, -4, -10, -10.5, -6.9, -4, -.2, 2.7, 1.6, .1, -.6, 0],
      },
      {
        name: 'tail', pivot: [119, 87], overlap: 2.5,
        outline: [122, 61, 116, 115, 1, 92, 1, 41, 89, 40],
        angle: [0, 1, 1.2, .2, -1.6, -1.2, 1.6, 4.1, 3.3, .8, -.7, -.5],
      },
    ],
  },

  // Lift the snout, part the tooth rows, then let the end of the tail settle.
  deinosuchus: {
    period: 10.4,
    parts: [
      {
        name: 'skull', pivot: [102, 82], overlap: 3.6,
        outline: [117, 58, 86, 107, 33, 111, 17, 88, 13, 43, 110, 43],
        angle: [0, .1, .8, 2.3, 4.4, 4.9, 4.6, 4.2, 4.4, 4.1, 2.4, .5, -.4, -.2, 0, 0],
      },
      {
        name: 'jaw', parent: 'skull', pivot: [96, 76], overlap: .45,
        outline: [21, 69, 29, 70, 37, 73, 48, 75.8, 61, 76.4, 72, 72.4, 80, 70.6, 88, 72, 96, 76, 93, 94, 83, 103, 51, 97, 19, 84],
        mouth: [65, 74.2, 72, 72, 80, 70, 88, 71.6, 95, 75, 95, 78, 87, 77, 79, 74, 70, 76, 56, 79],
        angle: [0, 0, 0, -.25, -3.6, -8.3, -8.9, -8, -8.2, -5.1, -.6, 0, 0, 0, 0, 0],
      },
      {
        name: 'scutes', pivot: [252, 119], overlap: 2.5,
        outline: [255, 93, 348, 85, 349, 146, 249, 150],
        angle: [0, -1.7, -2, -.6, .7, 1.5, .9, -.5, -2.5, -1.8, .1, 1.4, 3.2, 2.7, 1.1, .4],
      },
      {
        name: 'tail-tip', parent: 'scutes', pivot: [303, 112], overlap: 2.2,
        outline: [297, 90, 344, 88, 346, 133, 309, 134],
        angle: [1, .1, -2.8, -3.1, -1.3, .6, 2.1, 1.7, .8, -.9, -4.3, -3.8, .4, 5.1, 4.6, 2.3],
      },
    ],
  },

  // Perched wing stretch. The distal phalanx lags the wing root and the beak clicks twice.
  pteranodon: {
    period: 8.25,
    parts: [
      {
        name: 'far-wing', pivot: [91, 77], overlap: 3.5,
        outline: [80, 56, 98, 90, 77, 108, 57, 131, 43, 147, 19, 147, 12, 68],
        angle: [0, .4, 1.8, 5, 7.5, 6.8, 4, 1.4, -.6, .2, .1, -.3, -.4, 0, .3, 0],
      },
      {
        name: 'near-wing', pivot: [217, 93], overlap: 4.5,
        outline: [204, 51, 278, 17, 354, 66, 354, 189, 236, 189, 230, 135],
        angle: [0, -.8, -2.8, -4.9, -5.5, -4.2, -2.8, -.9, .25, 0, -.3, .15, .1, -.2, 0, 0],
      },
      {
        name: 'wingtip', parent: 'near-wing', pivot: [282, 68], overlap: 3.5,
        outline: [299, 47, 349, 91, 349, 185, 297, 184, 265, 89],
        angle: [0, .2, -.3, -2, -3.5, -4.1, -3.2, -1.4, -.2, .2, -.1, .2, 0, -.2, 0, 0],
      },
      {
        name: 'lower-beak', pivot: [119, 98], overlap: 1.65,
        outline: [110, 98, 137, 98, 94, 177, 65, 172, 85, 141, 100, 117, 108, 104],
        angle: [0, -.7, -1.8, -2.1, -2.3, -1, .6, .2, 0, 0, 3, 9.2, .5, 7.4, .3, -.3],
      },
    ],
  },

  // A long, two-joint tail sweep follows the head lift.
  tenontosaurus: {
    trimBottom: 2, // Two stray pixels along the source image's bottom edge.
    period: 8.9,
    parts: [
      {
        name: 'neck', pivot: [49, 85], overlap: 3.1,
        outline: [56, 68, 42, 102, 0, 98, 0, 52, 39, 52],
        angle: [0, .6, 3.2, 6.8, 6.2, 4.7, 5.3, 4.2, 1.1, -1.4, -2.1, -.5, 0, 0],
      },
      {
        name: 'tail', pivot: [184, 74], overlap: 3.5,
        outline: [180, 46, 359, 51, 359, 130, 188, 102],
        angle: [0, -.2, -.8, -1.3, -.5, 1.8, 4.9, 5.2, 2.2, -.4, -1.7, -1.2, -.5, -.2],
      },
      {
        name: 'tail-tip', parent: 'tail', pivot: [275, 78], overlap: 1.8,
        outline: [277, 59, 358, 68, 358, 123, 273, 97],
        angle: [0, -.4, -.4, -.6, -1.4, -2.2, -.1, 4.6, 7.8, 5.5, 1.2, -1, -.8, 0],
      },
    ],
  },

  // A slow intake and silent bellow, with a short forelimb curl at the crest.
  tyrannosaurus: {
    period: 9.75,
    parts: [
      {
        name: 'skull', pivot: [87, 75], overlap: 4.8,
        outline: [100, 51, 74, 99, 6, 83, 5, 22, 86, 22],
        angle: [0, .2, -.8, -2.1, -2.6, -.8, 3.4, 7.3, 8.4, 7.1, 5.7, 5.1, 2.2, -.5, -.2, 0],
      },
      {
        name: 'jaw', parent: 'skull', pivot: [75, 60], overlap: .6,
        outline: [10, 53, 17, 53, 24, 54.5, 32, 57.3, 39, 58.3, 48, 56.5, 54, 56.5, 60, 58.7, 68, 57.9, 75, 60, 73, 69, 67, 76, 56, 83, 6, 76],
        mouth: [52, 56, 60, 58, 68, 57.2, 74, 59, 74, 63, 66, 61, 59, 62, 46, 60],
        teeth: [[19,53.1,2.3],[21.5,53.7,2.7],[24.1,54.1,3.3],[27,55.2,3.4],
          [30,56.2,4],[33,57,4.4],[36,57.6,3.6],[39,58,3.5],[42,57.4,3.2],
          [44.8,56.9,2.8],[47.5,56.3,2.9],[50,56.2,2.1],[52.4,56.2,2]],
        angle: [0, 0, 0, 0, 0, -.35, -3.6, -10.8, -13.5, -12.2, -8.4, -2.2, 0, 0, 0, 0],
      },
      {
        name: 'far-claw', pivot: [107, 115], overlap: 1.35,
        outline: [102, 115, 110, 115, 113, 129, 101, 129],
        angle: [0, .4, .6, 1.6, 2.4, 3, -.5, -6.7, -12, -9, -4, 1.5, 2.5, .6, 0, 0],
      },
      {
        name: 'tail', pivot: [243, 116], overlap: 3,
        outline: [244, 91, 355, 67, 359, 133, 242, 141],
        angle: [0, -.7, -1.1, -.8, .2, 1.4, 2.5, 2.9, 1.8, -.3, -1.9, -1.4, -.5, .3, .6, .3],
      },
    ],
  },
};
