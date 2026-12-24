/** Kurzname und Richtwert für die Gesundheit (Tagesmittel in µg/m³) je Schadstoff, eine Wahrheit für Kacheln und Blatt. */
export const SCHADSTOFFE: Record<string, { name: string; richtwert: number }> = {
  pm2_5: { name: "PM2,5", richtwert: 15 },
  pm10: { name: "PM10", richtwert: 45 },
  o3: { name: "Ozon", richtwert: 100 },
  no2: { name: "NO2", richtwert: 25 },
};
