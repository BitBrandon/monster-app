"use client";
// Edit a food that is already logged: change the grams (calories and macros scale with them), the meal or any number by hand.
import { useState } from "react";
import { toast } from "sonner";
import { Actions, Field, Sheet, inputClass, inputStyle } from "@/components/finance/Sheet";
import { useBackClose } from "@/lib/useBackClose";
import { FoodEntry, MEAL_LABEL, Meal, nutritionApi } from "@/lib/nutrition";

const MEALS: Meal[] = ["desayuno", "comida", "merienda", "cena", "picoteo"];
const num = (s: string) => Number(s.replace(",", "."));
const fmt = (v: number | null | undefined) => (v == null ? "" : String(Math.round(v * 10) / 10).replace(".", ","));

export default function EditEntrySheet({ entry, onClose, onSaved }: { entry: FoodEntry; onClose: () => void; onSaved: () => void }) {
  useBackClose(onClose);
  const [name, setName] = useState(entry.name);
  const [meal, setMeal] = useState<Meal>(entry.meal);
  const [grams, setGrams] = useState(fmt(entry.grams));
  const [kcal, setKcal] = useState(fmt(entry.kcal));
  const [protein, setProtein] = useState(fmt(entry.protein_g));
  const [carbs, setCarbs] = useState(fmt(entry.carbs_g));
  const [fat, setFat] = useState(fmt(entry.fat_g));
  const [busy, setBusy] = useState(false);

  // Changing the grams rescales everything from the values the entry had when it was opened.
  function changeGrams(v: string) {
    setGrams(v);
    const g = num(v), g0 = entry.grams;
    if (!g0 || !(g > 0)) return;
    const f = g / g0;
    setKcal(fmt(entry.kcal * f));
    setProtein(fmt(entry.protein_g == null ? null : entry.protein_g * f));
    setCarbs(fmt(entry.carbs_g == null ? null : entry.carbs_g * f));
    setFat(fmt(entry.fat_g == null ? null : entry.fat_g * f));
  }

  const opt = (s: string) => (s.trim() === "" ? null : num(s));
  const valid = name.trim().length > 0 && Number.isFinite(num(kcal)) && kcal.trim() !== "";

  async function save() {
    setBusy(true);
    try {
      await nutritionApi.saveEntry(entry.entry_id, {
        date: entry.date, meal, name: name.trim(), grams: opt(grams), kcal: num(kcal),
        protein_g: opt(protein), carbs_g: opt(carbs), fat_g: opt(fat), source: entry.source, code: entry.code,
      });
      toast.success("Cambios guardados");
      onSaved(); onClose();
    } catch (e) { toast.error((e as Error).message || "No se pudo guardar"); setBusy(false); }
  }

  return (
    <Sheet title="Editar alimento" onClose={onClose}>
      <Field label="Nombre"><input value={name} onChange={e => setName(e.target.value)} className={inputClass} style={inputStyle} /></Field>
      <div className="flex gap-1.5 flex-wrap">
        {MEALS.map(m => (
          <button key={m} onClick={() => setMeal(m)} className="px-3 py-1.5 rounded-xl text-xs font-bold"
            style={meal === m ? { background: "var(--c-main)", color: "#fff" } : { ...inputStyle }}>{MEAL_LABEL[m]}</button>
        ))}
      </div>
      <Field label={entry.grams ? "Gramos (las calorías y macros se ajustan solas)" : "Gramos"}>
        <input value={grams} onChange={e => changeGrams(e.target.value)} inputMode="decimal" className={inputClass + " text-lg font-black"} style={inputStyle} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Calorías"><input value={kcal} onChange={e => setKcal(e.target.value)} inputMode="decimal" className={inputClass} style={inputStyle} /></Field>
        <Field label="Proteína (g)"><input value={protein} onChange={e => setProtein(e.target.value)} inputMode="decimal" className={inputClass} style={inputStyle} /></Field>
        <Field label="Hidratos (g)"><input value={carbs} onChange={e => setCarbs(e.target.value)} inputMode="decimal" className={inputClass} style={inputStyle} /></Field>
        <Field label="Grasa (g)"><input value={fat} onChange={e => setFat(e.target.value)} inputMode="decimal" className={inputClass} style={inputStyle} /></Field>
      </div>
      {!entry.grams && <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>Este alimento no tiene gramos guardados, así que los números no se ajustan solos: cámbialos a mano.</p>}
      <Actions onCancel={onClose} onSave={save} saving={busy} disabled={!valid} />
    </Sheet>
  );
}
