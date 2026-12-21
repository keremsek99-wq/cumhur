import {c} from './Print';

export const COLORS = {
  bg: {primary: c.ink}, text: {primary: c.paper},
  accent: {gold: c.gold}, metric: {green: c.green},
};
export const CATEGORY_TR: Record<string, string> = {
  economicCrisis: 'EKONOMİ', militaryUnrest: 'ORDU', publicProtest: 'SOKAK',
  corruptionScandal: 'YOLSUZLUK', foreignPressure: 'DİPLOMASİ', mafiaDemand: 'YERALTI',
  deepStateMove: 'DERİN DEVLET', opportunity: 'FIRSAT', naturalDisaster: 'AFET',
  electionSeason: 'SEÇİM',
  war: 'SAVAŞ', diplomaticCrisis: 'DİPLOMATİK KRİZ',
};
export const METRIC_TR: Record<string, string> = {
  economy: 'Ekonomi', publicSupport: 'Destek', stability: 'İstikrar', corruption: 'Yolsuzluk',
  militaryLoyalty: 'Ordu', foreignRelations: 'Dış ilişkiler',
  mediaControl: 'Medya',
};
