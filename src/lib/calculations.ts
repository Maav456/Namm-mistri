/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Basic civil engineering constants
const BRICK_VOLUME_WITH_MORTAR_CFT = (9 * 4.5 * 3) / 1728; // standard brick in inches converted to cft
// Actually, standard modular brick is roughly 0.07 cft with mortar.
// Common rule of thumb for 1 cubic meter: 500 bricks.
// For 100 Cubic Feet: ~1350 bricks.

export const calculateMaterials = (
  lengthFt: number,
  heightFt: number,
  thicknessInches: number,
  percentageWastage: number = 5
) => {
  const volumeCft = lengthFt * heightFt * (thicknessInches / 12);
  
  // Number of bricks (approx 13.5 bricks per cubic foot for standard size)
  const bricksRaw = volumeCft * 13.5;
  const bricks = Math.ceil(bricksRaw * (1 + percentageWastage / 100));

  // Cement and Sand (1:6 ratio mortar common for wall)
  // Mortar volume is approx 25-30% of wall volume
  const mortarVolumeCft = volumeCft * 0.3;
  
  // For 1:6 ratio (Total 7 parts)
  // 1 bag of cement = 1.25 cft
  const dryVolumeMultiplier = 1.33; // Mortar shrinks when wet
  const dryMortarVolume = mortarVolumeCft * dryVolumeMultiplier;
  
  const cementCft = (dryMortarVolume * 1) / 7;
  const sandCft = (dryMortarVolume * 6) / 7;
  
  const cementBags = Math.ceil(cementCft / 1.226); // 1.226 cft per 50kg bag

  return {
    volumeCft,
    bricks,
    cementBags,
    sandCft: Math.ceil(sandCft),
  };
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};
