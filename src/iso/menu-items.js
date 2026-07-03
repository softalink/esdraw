// Copyright (c) 2026 Softalink LLC
// SPDX-License-Identifier: MIT

// Shared descriptor of the shear commands, so the drawio plugin and the mxGraph
// demo present identical labels. Mirrors icograms' transform buttons: the four
// shears plus a reset.

export const SHEAR_MENU_ITEMS = [
  { id: 'isoShearLeft', label: 'Shear Left', direction: 'left' },
  { id: 'isoShearRight', label: 'Shear Right', direction: 'right' },
  { id: 'isoShearClockwise', label: 'Shear Clockwise', direction: 'cw' },
  { id: 'isoShearCounterclockwise', label: 'Shear Counterclockwise', direction: 'ccw' },
  { id: 'isoNoShear', label: 'No Shear', direction: 'none' },
];
