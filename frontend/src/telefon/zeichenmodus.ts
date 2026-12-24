// Farbmodus der Zeichnungen am Telefon: dunkel, im Nachtbetrieb nur Rot. Der Editor am Desktop schaltet die Nacht
// seiner Vorschau selbst (Kontext "telefon-nacht"). Beim Anlegen der Komponente aufrufen.
import { getContext } from "svelte";
import type { Modus } from "../zeichnung/farben";
import { nachtAktiv } from "./ansicht.svelte";

export function zeichenmodus(): () => Modus {
  const nacht = getContext<(() => boolean) | undefined>("telefon-nacht") ?? nachtAktiv;
  return () => (nacht() ? "nacht" : "dunkel");
}
