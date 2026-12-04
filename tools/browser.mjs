// Unsichtbarer Chrome für die Werkzeuge (rauchtest.mjs, readme-bild.mjs): aus dem Appkern (browser.mjs, HELF-76).
// Je Lauf ein eigener Chrome an einer Leitung statt an einem Port; endet der Lauf, auch hart, endet Chrome mit ihm und
// nichts bleibt liegen. Der Ort des Appkerns steht in APPKERN (Vorgabe: neben diesem Projekt, ../Appkern).
import { pathToFileURL } from "node:url";

const APPKERN = process.env.APPKERN ?? new URL("../../Appkern/", import.meta.url).pathname;

export const { oeffneSeite } = await import(pathToFileURL(`${APPKERN.replace(/\/?$/, "/")}oberflaeche/werkzeuge/browser.mjs`).href);
