/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ConstructionSite {
  id: string;
  name: string;
  location: string;
  createdAt: number;
}

export interface Laborer {
  id: string;
  siteId: string;
  name: string;
  role: string;
  dailyRate: number;
  totalPaid: number;
  totalEarned: number; // Calculated field
}

export interface AttendanceRecord {
  id: string;
  siteId: string;
  laborerId: string;
  date: string; // ISO YYYY-MM-DD
  status: 'present' | 'absent' | 'half-day';
  advancePaid: number;
}

export interface MaterialEstimate {
  id: string;
  siteId: string;
  label: string;
  length: number; // in feet
  width: number; // in feet
  height: number; // in feet
  wallThickness: number; // 4.5 or 9 inches
  bricks: number;
  cementBags: number;
  sandCft: number;
  createdAt: number;
}

export interface Photo {
  id: string;
  siteId: string;
  url: string;
  name: string;
  createdAt: number;
}

export interface MaterialRates {
  bricksPerThousand: number;
  cementPerBag: number;
  sandPerCft: number;
  laborDailyRateDefault: number;
}
