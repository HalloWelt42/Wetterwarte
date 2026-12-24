// Abspieler für Regen und Wolken: Schritte der Zeitleiste, Wiedergabe und Wahl des Zeitpunkts. Kennt die Karte nicht;
// welcher Schritt gerade gilt, meldet er über `zeige`. Beim Abspielen wartet er, bis die Bilder des nächsten Schritts
// geladen sind, sonst springen Regen und Wolken einzeln.
import { radarUrl, wolkenUrl } from "./bilder";
import { jetztStelle, type Schritt } from "./zeitleiste";

const TAKT_MS = 300;
const HALT_MS = 1500; // Pause auf jetzt und am Ende
const VORAUS = 8; // so viele Schritte lädt die Wiedergabe voraus

export class Abspieler {
  schritte = $state.raw<Schritt[]>([]);
  index = $state(0);
  spielt = $state(false);
  #takt: ReturnType<typeof setTimeout> | undefined;
  #geladen = new Map<string, Promise<void>>();
  #zeige: (schritt: Schritt) => void;

  constructor(zeige: (schritt: Schritt) => void) {
    this.#zeige = zeige;
  }

  get aktuell(): Schritt | undefined {
    return this.schritte[this.index];
  }

  get jetztIndex(): number {
    return jetztStelle(this.schritte);
  }

  /** Neue Schritte übernehmen. Steht der Abspieler auf jetzt und spielt nicht, folgt er dem neuen jetzt; sonst bleibt
   *  er auf demselben Zeitpunkt, solange es den noch gibt. */
  uebernimm(neu: Schritt[]): void {
    const vorher = this.aktuell;
    const folgtJetzt = !vorher || (!this.spielt && this.index === this.jetztIndex);
    this.schritte = neu;
    if (!neu.length) return this.stoppe();
    const gleich = vorher ? neu.findIndex((s) => s.zeit === vorher.zeit) : -1;
    this.index = folgtJetzt || gleich < 0 ? this.jetztIndex : gleich;
    const nun = this.aktuell!;
    if (nun.regen !== vorher?.regen || nun.wolken !== vorher?.wolken || nun.art !== vorher?.art) this.#zeige(nun);
  }

  waehle(i: number): void {
    this.stoppe();
    this.#setze(i);
  }

  aufJetzt(): void {
    this.waehle(this.jetztIndex);
  }

  umschalten(): void {
    if (this.spielt) this.stoppe();
    else this.starte();
  }

  starte(): void {
    if (this.spielt || this.schritte.length < 2) return;
    this.spielt = true;
    this.#weiter(0);
  }

  stoppe(): void {
    clearTimeout(this.#takt);
    this.spielt = false;
  }

  #weiter(pause: number): void {
    this.#takt = setTimeout(async () => {
      const naechster = this.index + 1 >= this.schritte.length ? 0 : this.index + 1;
      for (let k = 1; k < VORAUS; k++) void this.#lade(this.schritte[(naechster + k) % this.schritte.length]);
      await this.#lade(this.schritte[naechster]);
      if (!this.spielt) return;
      this.#setze(naechster);
      this.#weiter(naechster === this.jetztIndex || naechster === this.schritte.length - 1 ? HALT_MS : TAKT_MS);
    }, pause);
  }

  #lade(s: Schritt | undefined): Promise<unknown> {
    const urls = [s?.regen && radarUrl(s.regen), s?.wolken && wolkenUrl(s.wolken)].filter((u): u is string => !!u);
    return Promise.all(
      urls.map((url) => {
        if (!this.#geladen.has(url)) {
          this.#geladen.set(
            url,
            new Promise((fertig) => {
              const bild = new Image();
              bild.onload = bild.onerror = () => fertig(); // ein fehlendes Bild hält die Wiedergabe nicht auf
              bild.src = url;
            }),
          );
        }
        return this.#geladen.get(url);
      }),
    );
  }

  #setze(i: number): void {
    const s = this.schritte[i];
    if (!s || i === this.index) return;
    this.index = i;
    this.#zeige(s);
  }
}
