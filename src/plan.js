// =====================================================================
//  Plan por defecto, validación del JSON y generador de prompt
// =====================================================================
import { norm, num, musculoDe, e1rm, fmt, sumarDias } from "./lib.js";

const E = (nombre, maquina, musculo, seriesTarget, repsTarget, rpeTarget, descansoSegundos, alternativa, notasTecnicas) => ({
  nombre, maquina, musculo, seriesTarget, repsTarget, rpeTarget, descansoSegundos, alternativa, notasTecnicas,
});

// Plan de ejemplo: tonificar bajando grasa, 3 días, énfasis glúteos, piernas y espalda.
export const PLAN_EJEMPLO = {
  nombrePlan: "Tonificar · Glúteos, piernas y espalda (3 días)",
  semanasBloque: 5,
  dias: [
    {
      nombreDia: "Día A · Glúteos y cuádriceps",
      ejercicios: [
        E("Hip thrust en máquina", "Hip thrust", "Glúteos", 4, "8-12", 8, 120, "Hip thrust con barra en banco",
          "Mentón al pecho y costillas abajo. Empujá con los talones y apretá glúteos 1 segundo arriba, sin arquear la zona lumbar."),
        E("Prensa 45°", "Prensa", "Cuádriceps", 3, "10-12", 8, 120, "Sentadilla en Smith",
          "Pies altos y abiertos para sumar glúteo. Bajá hasta 90° de rodilla sin despegar la cadera del respaldo."),
        E("Sentadilla búlgara con mancuernas", "Zona libre", "Glúteos", 3, "8-12", 8, 90, "Zancada en Smith",
          "Torso levemente inclinado hacia adelante. La rodilla de adelante sigue la punta del pie."),
        E("Silla extensora", "Extensora", "Cuádriceps", 3, "10-12", 9, 75, "Prensa con pies bajos",
          "Alineá el eje de la máquina con la rodilla. Pausa de 1 segundo arriba."),
        E("Abductora", "Abductora", "Glúteos", 3, "12-15", 9, 60, "Abducción en polea baja",
          "Inclinate un poco hacia adelante para enfatizar glúteo medio. Volvé lento."),
        E("Jalón al pecho", "Jalón", "Espalda", 3, "10-12", 8, 90, "Jalón con agarre neutro",
          "Llevá la barra a la parte alta del pecho sacando pecho. Codos hacia abajo y atrás."),
      ],
    },
    {
      nombreDia: "Día B · Espalda y tren superior",
      ejercicios: [
        E("Remo sentado en máquina", "Remo", "Espalda", 4, "8-12", 8, 90, "Remo en polea baja",
          "Pecho contra el apoyo. Tirá con los codos y juntá escápulas al final."),
        E("Jalón al pecho agarre neutro", "Jalón", "Espalda", 3, "10-12", 8, 90, "Pullover en polea alta",
          "Agarre neutro, hombros lejos de las orejas. Bajada controlada en 2 segundos."),
        E("Press de hombro en máquina", "Press hombro", "Hombros", 3, "10-12", 8, 90, "Press con mancuernas sentada",
          "Espalda apoyada entera. No arquees la zona lumbar al empujar."),
        E("Press de pecho en máquina", "Press pecho", "Pecho", 3, "10-12", 8, 90, "Flexiones inclinadas en banco",
          "Escápulas juntas y abajo. Asas a la altura media del pecho."),
        E("Elevaciones laterales con mancuernas", "Zona libre", "Hombros", 3, "12-15", 9, 60, "Elevación lateral en polea",
          "Subí hasta la altura de los hombros guiando con el codo, sin impulso."),
        E("Plancha frontal", "Colchoneta", "Core", 3, "30-45", 8, 45, "Pallof press en polea",
          "Glúteos apretados y costillas abajo. Contá segundos como reps."),
      ],
    },
    {
      nombreDia: "Día C · Glúteos y femorales",
      ejercicios: [
        E("Peso muerto rumano con mancuernas", "Zona libre", "Femorales", 4, "8-10", 8, 120, "Peso muerto rumano en Smith",
          "Cadera atrás con rodillas apenas flexionadas. Mancuernas pegadas a las piernas y espalda neutra."),
        E("Hip thrust en máquina", "Hip thrust", "Glúteos", 3, "10-12", 8, 120, "Puente de glúteo con mancuerna",
          "Mismo patrón del día A con un poco menos de carga y más reps."),
        E("Camilla femoral", "Femoral acostada", "Femorales", 3, "10-12", 8, 75, "Femoral sentada",
          "Cadera pegada al banco. Subí rápido y bajá lento."),
        E("Patada de glúteo en polea", "Polea baja", "Glúteos", 3, "12-15", 9, 60, "Patada en máquina de glúteo",
          "Torso quieto. Llevá la pierna atrás sin arquear la espalda."),
        E("Remo con mancuerna a una mano", "Zona libre", "Espalda", 3, "10-12", 8, 75, "Remo en máquina unilateral",
          "Apoyá mano y rodilla en el banco. Llevá el codo hacia la cadera."),
        E("Extensión de tríceps en polea", "Polea alta", "Brazos", 2, "12-15", 9, 60, "Fondos en banco",
          "Codos pegados al cuerpo. Extendé por completo."),
      ],
    },
  ],
};

export const CARDIO_FINAL = "Cardio final de 10 a 15 minutos: cinta inclinada (8–12 %) a paso firme o escaladora suave. Tenés que poder hablar con frases cortas.";

// ---------- Validación ----------
export function limpiarJSON(texto) {
  let t = (texto || "").trim();
  t = t.replace(/^```(?:json|JSON)?\s*/m, "").replace(/```\s*$/m, "").trim();
  const ini = t.indexOf("{");
  const fin = t.lastIndexOf("}");
  if (ini > -1 && fin > ini) t = t.slice(ini, fin + 1);
  return t;
}

export function validarPlan(obj) {
  if (!obj || typeof obj !== "object") throw new Error("El contenido no es un objeto JSON.");
  if (typeof obj.nombrePlan !== "string" || !obj.nombrePlan.trim()) throw new Error('Falta "nombrePlan".');
  if (!Array.isArray(obj.dias) || obj.dias.length === 0) throw new Error('"dias" tiene que ser una lista con al menos un día.');
  const dias = obj.dias.map((d, i) => {
    if (!d || !Array.isArray(d.ejercicios) || d.ejercicios.length === 0)
      throw new Error(`El día ${i + 1} no tiene una lista "ejercicios".`);
    return {
      nombreDia: String(d.nombreDia || `Día ${i + 1}`),
      ejercicios: d.ejercicios.map((e, j) => {
        if (!e || typeof e.nombre !== "string" || !e.nombre.trim())
          throw new Error(`Al ejercicio ${j + 1} del día ${i + 1} le falta "nombre".`);
        return {
          nombre: e.nombre.trim(),
          maquina: e.maquina == null ? "" : String(e.maquina),
          musculo: musculoDe(e.nombre, e.musculo),
          seriesTarget: num(e.seriesTarget, 3),
          repsTarget: String(e.repsTarget ?? "10"),
          rpeTarget: num(e.rpeTarget, 8),
          descansoSegundos: num(e.descansoSegundos, 90),
          alternativa: e.alternativa ? String(e.alternativa) : "",
          notasTecnicas: String(e.notasTecnicas || ""),
        };
      }),
    };
  });
  const sem = num(obj.semanasBloque, 5);
  return { nombrePlan: obj.nombrePlan.trim(), semanasBloque: Math.min(8, Math.max(3, sem)), dias };
}

// Completa datos que faltan en planes guardados por la versión 1
export function normalizarPlan(p) {
  try {
    return validarPlan(p);
  } catch {
    return PLAN_EJEMPLO;
  }
}

// ---------- Historial resumido para la IA ----------
export function resumenHistorial(series, hoy) {
  const desde = sumarDias(hoy, -35);
  const porEj = {};
  series
    .filter((s) => s.fecha >= desde && s.tipo !== "Calentamiento")
    .forEach((s) => {
      const k = norm(s.ejercicio);
      const r = (porEj[k] ||= { nombre: s.ejercicio, mejor: null, ultimas: {} });
      if (!r.mejor || e1rm(s.peso, s.reps) > e1rm(r.mejor.peso, r.mejor.reps)) r.mejor = s;
      (r.ultimas[s.fecha] ||= []).push(s);
    });
  const lineas = Object.values(porEj).map((r) => {
    const fechas = Object.keys(r.ultimas).sort();
    const ult = r.ultimas[fechas[fechas.length - 1]];
    const rpe = ult.reduce((a, s) => a + (s.rpe || 8), 0) / ult.length;
    return `- ${r.nombre}: última sesión ${ult.map((s) => `${fmt(s.peso)}kg×${s.reps}`).join(", ")} (RPE medio ${fmt(rpe)}); mejor serie ${fmt(r.mejor.peso)}kg×${r.mejor.reps}; ${fechas.length} sesiones en 5 semanas`;
  });
  return lineas.join("\n");
}

// ---------- Prompt ----------
export function construirPrompt(f, { historial, planActual, rotar }) {
  const ejerciciosActuales = planActual ? [...new Set(planActual.dias.flatMap((d) => d.ejercicios.map((e) => e.nombre)))].join(", ") : "";
  return `Actuá como entrenador/a personal certificado/a que trabaja en gimnasios Smart Fit y se especializa en mujeres que quieren tonificar mientras bajan grasa.

Datos de la alumna:
- Días por semana: ${f.dias}
- Minutos por sesión: ${f.minutos}
- Peso corporal actual: ${f.peso || "no indicado"} kg
- Objetivo principal: ${f.objetivo}
- Énfasis muscular: ${f.enfasis}
- Lesiones o precauciones: ${f.lesiones?.trim() || "ninguna"}
${historial ? `\nHistorial real de las últimas 5 semanas (cargas, reps y RPE):\n${historial}\nUsá estas cargas para fijar el punto de partida de cada ejercicio y mencionalo en notasTecnicas cuando corresponda.\n` : ""}${
    rotar && ejerciciosActuales
      ? `\nRotación: el bloque actual usó estos ejercicios: ${ejerciciosActuales}. Mantené los 2 o 3 básicos que más progresaron y cambiá el resto por variantes que trabajen el mismo músculo.\n`
      : ""
  }
Reglas de programación:
1. Solo equipamiento habitual de Smart Fit: máquinas guiadas, poleas, Smith, mancuernas, bancos y colchonetas.
2. Exactamente ${f.dias} días. Cada día empieza con 1 o 2 ejercicios multiarticulares y termina con aislamiento; que entre en ${f.minutos} minutos.
3. Volumen semanal de 10 a 20 series efectivas por grupo muscular prioritario (${f.enfasis}) y de 6 a 10 para el resto.
4. Fuerza en rangos de 8 a 12 repeticiones para la mayoría de los ejercicios, RPE 7 a 9.
5. Progresión doble: cuando se completan todas las series en el tope del rango, se suben 2,5 kg.
6. Bloque de ${f.semanas} semanas cuya última semana es de descarga (la app la aplica sola).
7. Para cada ejercicio, una "alternativa" que use otra máquina por si la principal está ocupada.
8. "musculo" tiene que ser uno de: Glúteos, Cuádriceps, Femorales, Espalda, Pecho, Hombros, Brazos, Core.
9. "notasTecnicas": 1 o 2 frases de postura y técnica en español rioplatense.

Respondé ÚNICAMENTE con JSON puro y válido, sin texto antes ni después, sin markdown ni comentarios, con este esquema exacto:
{ "nombrePlan": "...", "semanasBloque": ${f.semanas}, "dias": [{ "nombreDia": "...", "ejercicios": [{ "nombre": "...", "maquina": "...", "musculo": "Glúteos", "seriesTarget": 4, "repsTarget": "8-12", "rpeTarget": 8, "descansoSegundos": 90, "alternativa": "...", "notasTecnicas": "..." }] }] }`;
}
