// =====================================================================
//  Utilidades, cálculos de entrenamiento y migración de datos
// =====================================================================
import { useState, useEffect } from "react";

export const LS = {
  plan: "gtp_plan",
  dia: "gtp_dia",
  series: "gtp_series",
  maquinas: "gtp_maquinas",
  prs: "gtp_prs",
  bienestar: "gtp_bienestar",
  ia: "gtp_ia_form",
  cola: "gtp_cola_sync",
  url: "gtp_url_sheets",
  // v2
  sesiones: "gtp_sesiones", // { "2026-12-14": { flojo: true, cardio: true } }
  metas: "gtp_metas", // { diasSemana, pasos, proteinaGkg }
  bloque: "gtp_bloque", // { inicio: "YYYY-MM-DD", semanas: 5 }
};

export const leer = (k, def) => {
  try {
    const v = localStorage.getItem(k);
    return v == null ? def : JSON.parse(v);
  } catch {
    return def;
  }
};
export const escribir = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: la app sigue en memoria */
  }
};

export function usePersistente(clave, inicial) {
  const [v, setV] = useState(() => leer(clave, typeof inicial === "function" ? inicial() : inicial));
  useEffect(() => {
    escribir(clave, v);
  }, [clave, v]);
  return [v, setV];
}

export const vibrar = (p = 40) => {
  try {
    navigator.vibrate && navigator.vibrate(p);
  } catch {
    /* sin soporte */
  }
};

// ---------- Fechas (siempre locales) ----------
export const hoyISO = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const aFecha = (f) => {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const sumarDias = (f, n) => {
  const d = aFecha(f);
  d.setDate(d.getDate() + n);
  return hoyISO(d);
};
export const difDias = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 86400000);
export const lunesDe = (f) => {
  const d = aFecha(f);
  const dow = (d.getDay() + 6) % 7; // 0 = lunes
  return sumarDias(f, -dow);
};
export const fechaCorta = (f) => {
  const [, m, d] = f.split("-");
  return `${Number(d)}/${Number(m)}`;
};

export const norm = (s) =>
  (s || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
export const num = (v, d) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Number(v) : d);
export const fmt = (n, dec = 1) =>
  Number.isFinite(n) ? n.toLocaleString("es-AR", { maximumFractionDigits: dec, minimumFractionDigits: 0 }) : "–";
export const red25 = (n) => Math.max(0, Math.round(n / 2.5) * 2.5);

// ---------- Fuerza ----------
// 1RM estimado (Epley). Con más de 12 reps la estimación pierde precisión, pero sirve para comparar.
export const e1rm = (peso, reps) => (peso > 0 && reps > 0 ? (reps === 1 ? peso : peso * (1 + reps / 30)) : 0);

export function rangoReps(repsTarget) {
  const ns = String(repsTarget || "")
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number);
  if (!ns.length) return [8, 12];
  return [Math.min(...ns), Math.max(...ns)];
}

const efectivas = (arr) => arr.filter((s) => s.tipo !== "Calentamiento");

/**
 * Carga sugerida para hoy con doble progresión:
 * - Todas las series efectivas de la última sesión llegaron al tope del rango con RPE ≤ 9 → +2,5 kg.
 * - Alguna serie quedó por debajo del mínimo del rango → mismo peso (o −2,5 kg si quedó muy lejos).
 * - Si no, mismo peso buscando 1 rep más.
 * En semana de descarga: −10 % de carga y la mitad de series.
 */
export function sugerencia(series, nombre, repsTarget, hoy, descarga) {
  const k = norm(nombre);
  const [lo, hi] = rangoReps(repsTarget);
  const previas = series.filter((s) => norm(s.ejercicio) === k && s.fecha < hoy);
  if (!previas.length) return null;
  const ultimaFecha = previas[previas.length - 1].fecha;
  const sesion = efectivas(previas.filter((s) => s.fecha === ultimaFecha));
  if (!sesion.length) return null;
  const peso = Math.max(...sesion.map((s) => s.peso));
  const top = sesion.filter((s) => s.peso === peso);
  const rpeProm = top.reduce((a, s) => a + (s.rpe || 8), 0) / top.length;
  let p = peso;
  let reps = lo;
  let motivo;
  if (top.every((s) => s.reps >= hi) && rpeProm <= 9) {
    p = peso + 2.5;
    reps = lo;
    motivo = `La última vez completaste ${hi} reps en todas las series. Subí 2,5 kg.`;
  } else if (top.some((s) => s.reps < lo - 2)) {
    p = red25(peso - 2.5);
    reps = lo;
    motivo = `La última vez quedaste lejos de ${lo} reps. Bajá un poco y sumá reps.`;
  } else {
    const minReps = Math.min(...top.map((s) => s.reps));
    reps = Math.min(hi, Math.max(lo, minReps + 1));
    motivo = `Mismo peso que la última vez (${fmt(peso)} kg). Buscá 1 rep más por serie.`;
  }
  if (descarga) {
    p = red25(p * 0.9);
    motivo = "Semana de descarga: 10 % menos de carga y la mitad de series. Te recuperás para volver más fuerte.";
  }
  return { peso: p, reps, motivo, fecha: ultimaFecha };
}

// ---------- Músculos ----------
export const MUSCULOS = ["Glúteos", "Cuádriceps", "Femorales", "Espalda", "Pecho", "Hombros", "Brazos", "Core"];
const PISTAS = [
  ["Glúteos", ["hip thrust", "puente", "glute", "glúte", "patada", "abductor", "abducción", "kickback"]],
  ["Femorales", ["femoral", "curl de pierna", "peso muerto", "rumano", "camilla"]],
  ["Cuádriceps", ["prensa", "sentadilla", "extensora", "extensión de pierna", "hack", "zancada", "estocada", "búlgara", "bulgara", "step"]],
  ["Espalda", ["jalón", "jalon", "remo", "dominada", "pullover", "dorsal", "face pull"]],
  ["Pecho", ["pecho", "press de banca", "press banca", "peck", "apertura", "fondos", "flexiones"]],
  ["Hombros", ["hombro", "militar", "lateral", "elevación", "elevaciones", "deltoide", "press arnold"]],
  ["Brazos", ["bíceps", "biceps", "tríceps", "triceps", "curl", "martillo"]],
  ["Core", ["plancha", "abdominal", "crunch", "pallof", "core", "rueda"]],
];
export function musculoDe(nombre, explicito) {
  if (explicito && MUSCULOS.some((m) => norm(m) === norm(explicito))) return MUSCULOS.find((m) => norm(m) === norm(explicito));
  if (explicito) {
    const e = norm(explicito);
    for (const [m, ks] of PISTAS) if (ks.some((k) => e.includes(norm(k))) || e.includes(norm(m))) return m;
  }
  const n = norm(nombre);
  for (const [m, ks] of PISTAS) if (ks.some((k) => n.includes(norm(k)))) return m;
  return "Otros";
}

// ---------- Ciclo menstrual ----------
export function infoCiclo(bienestar, hoy) {
  const dias = bienestar
    .filter((b) => b.periodo)
    .map((b) => b.fecha)
    .sort();
  const inicios = [];
  dias.forEach((f, i) => {
    if (i === 0 || difDias(dias[i - 1], f) > 3) inicios.push(f);
  });
  if (!inicios.length) return null;
  const largos = inicios.slice(1).map((f, i) => difDias(inicios[i], f)).filter((n) => n >= 20 && n <= 40);
  const largo = largos.length ? Math.round(largos.reduce((a, b) => a + b, 0) / largos.length) : 28;
  return { inicios, largo, fase: (f) => faseDe(inicios, largo, f), hoy: faseDe(inicios, largo, hoy) };
}
export const FASES = {
  Menstrual: {
    color: "bg-rose-400",
    texto: "text-rose-300",
    tip: "Escuchá a tu cuerpo. Si hay dolor o cansancio, el día flojo cuenta igual. Moverte suele aliviar.",
  },
  Folicular: {
    color: "bg-emerald-400",
    texto: "text-emerald-300",
    tip: "Suele ser buena ventana para subir cargas y buscar récords.",
  },
  Ovulatoria: {
    color: "bg-amber-400",
    texto: "text-amber-300",
    tip: "Fuerza alta. Entrá bien en calor y cuidá la técnica en rodillas.",
  },
  Lútea: {
    color: "bg-violet-400",
    texto: "text-violet-300",
    tip: "La energía puede bajar y es normal retener líquido. Mantené cargas, priorizá técnica y mirá el peso promedio semanal, no el diario.",
  },
};
function faseDe(inicios, largo, f) {
  const prev = inicios.filter((i) => i <= f).pop();
  if (!prev) return null;
  const dia = difDias(prev, f) + 1;
  if (dia > largo + 10) return null; // sin datos recientes
  const ov = Math.max(10, largo - 14);
  const nombre = dia <= 5 ? "Menstrual" : dia < ov ? "Folicular" : dia <= ov + 2 ? "Ovulatoria" : "Lútea";
  return { dia, nombre };
}

// ---------- Semanas y rachas ----------
export function diasEntrenados(series, sesiones) {
  const s = new Set(series.map((x) => x.fecha));
  Object.entries(sesiones || {}).forEach(([f, v]) => v && (v.flojo || v.cardio) && s.add(f));
  return s;
}
export function rachaSemanal(dias, meta, hoy) {
  const lunesHoy = lunesDe(hoy);
  const cuenta = (lunes) => {
    let n = 0;
    for (let i = 0; i < 7; i++) if (dias.has(sumarDias(lunes, i))) n++;
    return n;
  };
  const estaSemana = cuenta(lunesHoy);
  let racha = estaSemana >= meta ? 1 : 0;
  let l = sumarDias(lunesHoy, -7);
  for (let i = 0; i < 520; i++) {
    if (cuenta(l) >= meta) racha++;
    else break;
    l = sumarDias(l, -7);
  }
  let mejor = 0;
  let actual = 0;
  const primera = [...dias].sort()[0];
  if (primera) {
    for (let w = lunesDe(primera); w <= lunesHoy; w = sumarDias(w, 7)) {
      if (cuenta(w) >= meta) mejor = Math.max(mejor, ++actual);
      else if (w !== lunesHoy) actual = 0;
    }
  }
  return { racha, estaSemana, mejor, lunesHoy };
}

// ---------- Peso: promedios semanales ----------
export function promediosSemanales(bienestar, hoy, semanas = 8) {
  const out = [];
  const lunesHoy = lunesDe(hoy);
  for (let i = semanas - 1; i >= 0; i--) {
    const l = sumarDias(lunesHoy, -7 * i);
    const fin = sumarDias(l, 6);
    const vals = bienestar.filter((b) => b.fecha >= l && b.fecha <= fin && num(b.pesoCorporal, 0) > 0).map((b) => Number(b.pesoCorporal));
    out.push({ lunes: l, prom: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, n: vals.length });
  }
  return out;
}
export function promedioVentana(bienestar, desde, hasta, campo) {
  const v = bienestar.filter((b) => b.fecha >= desde && b.fecha <= hasta && num(b[campo], 0) > 0).map((b) => Number(b[campo]));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

// ---------- Logros ----------
export function calcularLogros({ series, sesiones, bienestar, rachaInfo, dias }) {
  const nSes = dias.size;
  const nSeries = series.length;
  const nPR = series.filter((s) => s.esPR).length;
  const flojos = Object.values(sesiones || {}).filter((s) => s && s.flojo).length;
  const medidas = bienestar.filter((b) => num(b.cintura, 0) > 0).length;
  const proteina = bienestar.filter((b) => b.proteina).length;
  const L = (id, titulo, desc, valor, meta) => ({ id, titulo, desc, ok: valor >= meta, progreso: Math.min(valor, meta), meta });
  return [
    L("primera", "Primer paso", "Registrá tu primera serie", nSeries, 1),
    L("s5", "Arrancó el hábito", "5 días entrenados", nSes, 5),
    L("s10", "Diez de diez", "10 días entrenados", nSes, 10),
    L("s25", "Constante", "25 días entrenados", nSes, 25),
    L("s50", "Imparable", "50 días entrenados", nSes, 50),
    L("r1", "Semana cumplida", "Cumplí tu meta semanal", rachaInfo.mejor, 1),
    L("r4", "Un mes firme", "4 semanas seguidas cumpliendo", rachaInfo.mejor, 4),
    L("r8", "Dos meses firme", "8 semanas seguidas cumpliendo", rachaInfo.mejor, 8),
    L("pr1", "Primer récord", "Superá una marca personal", nPR, 1),
    L("pr10", "Coleccionista", "10 récords personales", nPR, 10),
    L("flojo", "Mejor poco que nada", "Completá un día flojo", flojos, 1),
    L("medidas", "Cinta métrica", "Registrá cintura y cadera", medidas, 1),
    L("prot", "Proteína al día", "7 días llegando a tu proteína", proteina, 7),
    L("c100", "Cien series", "100 series registradas", nSeries, 100),
  ];
}

// ---------- CSV ----------
export function aCSV(filas, columnas) {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columnas.join(","), ...filas.map((f) => columnas.map((c) => esc(f[c])).join(","))].join("\n");
}
