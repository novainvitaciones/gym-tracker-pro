// =====================================================================
//  Pestaña PROGRESO
// =====================================================================
import React, { useState, useMemo } from "react";
import {
  Flame, Heart, Trophy, Save, Check, Footprints, Beef, Ruler, Scale, Dumbbell, CalendarDays, Award, HeartPulse, Lock, ArrowDown, ArrowUp,
} from "lucide-react";
import { Tarjeta, Titulo, Opcion, Plegable, Barra } from "./ui.jsx";
import {
  vibrar, hoyISO, sumarDias, num, fmt, e1rm, norm, promediosSemanales, promedioVentana, calcularLogros, MUSCULOS, FASES, fechaCorta, difDias, musculoDe,
} from "./lib.js";

const SECCIONES = ["Hoy", "Cuerpo", "Fuerza", "Logros"];
const DIAS_SEM = ["L", "M", "X", "J", "V", "S", "D"];

export default function Progreso(props) {
  const [seccion, setSeccion] = useState("Hoy");
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black text-white">Progreso</h1>
      </header>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-900 p-1">
        {SECCIONES.map((s) => (
          <button
            key={s}
            onClick={() => {
              vibrar(20);
              setSeccion(s);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-semibold ${seccion === s ? "bg-zinc-700 text-white" : "text-zinc-400"}`}
          >
            {s}
          </button>
        ))}
      </div>
      {seccion === "Hoy" && <SeccionHoy {...props} />}
      {seccion === "Cuerpo" && <SeccionCuerpo {...props} />}
      {seccion === "Fuerza" && <SeccionFuerza {...props} />}
      {seccion === "Logros" && <SeccionLogros {...props} />}
    </div>
  );
}

// ---------------------------------------------------------------------
function SeccionHoy({ bienestar, setBienestar, sync, metas, setMetas, rachaInfo, dias }) {
  const hoy = hoyISO();
  const deHoy = bienestar.find((b) => b.fecha === hoy) || {};
  const ultimoPeso = [...bienestar].reverse().find((b) => num(b.pesoCorporal, 0) > 0)?.pesoCorporal ?? "";
  const ultimaMedida = [...bienestar].reverse().find((b) => num(b.cintura, 0) > 0);
  const tocaMedir = !ultimaMedida || difDias(ultimaMedida.fecha, hoy) >= 14;

  const [f, setF] = useState({
    pesoCorporal: deHoy.pesoCorporal ?? ultimoPeso,
    pasos: deHoy.pasos ?? "",
    proteina: !!deHoy.proteina,
    periodo: !!deHoy.periodo,
    energia: deHoy.energia ?? 3,
    cintura: deHoy.cintura ?? "",
    cadera: deHoy.cadera ?? "",
    notas: deHoy.notas ?? "",
  });
  const [ok, setOk] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const pesoN = num(f.pesoCorporal, num(ultimoPeso, 0));
  const protG = pesoN ? Math.round(pesoN * metas.proteinaGkg) : null;

  function guardar(e) {
    e.preventDefault();
    vibrar(40);
    const reg = {
      fecha: hoy,
      pesoCorporal: f.pesoCorporal === "" ? "" : num(f.pesoCorporal, ""),
      pasos: f.pasos === "" ? "" : Math.round(num(f.pasos, 0)),
      proteina: f.proteina,
      periodo: f.periodo,
      energia: f.energia,
      cintura: f.cintura === "" ? "" : num(f.cintura, ""),
      cadera: f.cadera === "" ? "" : num(f.cadera, ""),
      notas: f.notas.trim(),
      hora: new Date().toISOString(),
    };
    setBienestar((x) => [...x.filter((b) => b.fecha !== hoy), reg].sort((a, b) => a.fecha.localeCompare(b.fecha)));
    sync("guardarBienestar", reg);
    setOk(true);
    setTimeout(() => setOk(false), 2000);
  }

  const lunes = rachaInfo.lunesHoy;
  return (
    <>
      <Tarjeta>
        <Titulo
          icon={Flame}
          color="text-amber-400"
          extra={<span className="text-sm font-bold text-amber-300">{rachaInfo.racha} sem de racha</span>}
        >
          Tu semana
        </Titulo>
        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEM.map((d, i) => {
            const fch = sumarDias(lunes, i);
            const hecho = dias.has(fch);
            const esHoy = fch === hoy;
            return (
              <div key={d} className="text-center">
                <div className="mb-1 text-[11px] font-medium text-zinc-500">{d}</div>
                <div
                  className={`grid aspect-square place-items-center rounded-full text-sm font-bold ${
                    hecho ? "bg-emerald-500 text-zinc-950" : esHoy ? "ring-2 ring-white text-zinc-300" : "bg-zinc-800 text-zinc-600"
                  }`}
                >
                  {hecho ? <Check size={16} /> : Number(fch.slice(8))}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-zinc-400">
          {rachaInfo.estaSemana >= metas.diasSemana
            ? "¡Meta semanal cumplida! Lo que sumes ahora es extra."
            : `Te ${metas.diasSemana - rachaInfo.estaSemana === 1 ? "falta 1 día" : `faltan ${metas.diasSemana - rachaInfo.estaSemana} días`} para cumplir la semana. Un día flojo también cuenta.`}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-zinc-500">Meta</span>
          {[2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => {
                vibrar(20);
                setMetas({ ...metas, diasSemana: n });
              }}
              className={`min-h-[40px] flex-1 rounded-lg text-sm font-semibold ${metas.diasSemana === n ? "bg-amber-500 text-zinc-950" : "bg-zinc-800 text-zinc-400"}`}
            >
              {n}
            </button>
          ))}
          <span className="text-xs text-zinc-500">días</span>
        </div>
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={Heart}>Check-in de hoy</Titulo>
        <form onSubmit={guardar} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-400">
                <Scale size={12} /> Peso (kg)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={f.pesoCorporal}
                onChange={(e) => set("pesoCorporal", e.target.value)}
                placeholder="62,5"
                className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-lg font-bold text-white outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-400">
                <Footprints size={12} /> Pasos
              </span>
              <input
                type="number"
                inputMode="numeric"
                value={f.pasos}
                onChange={(e) => set("pasos", e.target.value)}
                placeholder={String(metas.pasos)}
                className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-lg font-bold text-white outline-none focus:border-emerald-500"
              />
            </label>
          </div>
          {f.pasos !== "" && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <div className="flex-1">
                <Barra pct={(num(f.pasos, 0) / metas.pasos) * 100} />
              </div>
              {Math.round((num(f.pasos, 0) / metas.pasos) * 100)}% de {metas.pasos.toLocaleString("es-AR")}
            </div>
          )}
          <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3">
            <input type="checkbox" checked={f.proteina} onChange={(e) => set("proteina", e.target.checked)} className="h-6 w-6 accent-emerald-500" />
            <span className="flex items-center gap-1.5 text-sm text-zinc-200">
              <Beef size={16} className="text-amber-400" />
              Llegué a mi proteína{protG ? ` (~${protG} g)` : ""}
            </span>
          </label>
          <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3">
            <input type="checkbox" checked={f.periodo} onChange={(e) => set("periodo", e.target.checked)} className="h-6 w-6 accent-rose-400" />
            <span className="text-sm text-zinc-200">Estoy con el período hoy</span>
          </label>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">Energía</span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Opcion key={n} activo={f.energia === n} onClick={() => set("energia", n)} tono={n <= 2 ? "rose" : "emerald"}>
                  {["Nula", "Baja", "Normal", "Buena", "Alta"][n - 1]}
                </Opcion>
              ))}
            </div>
          </div>
          <Plegable titulo={tocaMedir ? "Medidas · ¡te toca!" : "Medidas"} abierto={false} resumen={ultimaMedida ? `última ${fechaCorta(ultimaMedida.fecha)}` : "cada 2 semanas"}>
            <p className="text-xs text-zinc-500">Medí en ayunas, cinta a la altura del ombligo (cintura) y en la parte más ancha de la cadera.</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["cintura", "Cintura (cm)"],
                ["cadera", "Cadera (cm)"],
              ].map(([k, l]) => (
                <label key={k} className="block">
                  <span className="mb-1.5 block text-xs font-medium text-zinc-400">{l}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={f[k]}
                    onChange={(e) => set(k, e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-lg font-bold text-white outline-none focus:border-emerald-500"
                  />
                </label>
              ))}
            </div>
            <p className="text-xs text-zinc-500">Si querés, sacate una foto con la misma luz y ropa; queda en tu galería, no en la app.</p>
          </Plegable>
          <textarea
            value={f.notas}
            onChange={(e) => set("notas", e.target.value)}
            rows={2}
            placeholder="Notas: cómo dormiste, cómo te sentiste…"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-base text-white outline-none focus:border-emerald-500"
          />
          <button type="submit" className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 font-bold text-zinc-950 active:bg-emerald-400">
            {ok ? <Check size={20} /> : <Save size={20} />} {ok ? "Guardado" : deHoy.fecha ? "Actualizar check-in" : "Guardar check-in"}
          </button>
        </form>
      </Tarjeta>
    </>
  );
}

// ---------------------------------------------------------------------
function SeccionCuerpo({ bienestar, series, ciclo }) {
  const hoy = hoyISO();
  const semanas = promediosSemanales(bienestar, hoy, 8);
  const vals = semanas.filter((s) => s.prom != null).map((s) => s.prom);
  const min = vals.length ? Math.min(...vals) - 0.5 : 0;
  const max = vals.length ? Math.max(...vals) + 0.5 : 1;
  const conDatos = semanas.filter((s) => s.prom != null);
  const delta = conDatos.length >= 2 ? conDatos[conDatos.length - 1].prom - conDatos[conDatos.length - 2].prom : null;
  const medidas = bienestar.filter((b) => num(b.cintura, 0) > 0 || num(b.cadera, 0) > 0).slice(-6).reverse();

  // Rendimiento por fase: e1RM de cada serie relativo al mejor de ese ejercicio
  const porFase = useMemo(() => {
    if (!ciclo) return null;
    const mejor = {};
    series.forEach((s) => {
      const k = norm(s.ejercicio);
      mejor[k] = Math.max(mejor[k] || 0, e1rm(s.peso, s.reps));
    });
    const acc = {};
    series
      .filter((s) => s.tipo !== "Calentamiento" && s.peso > 0)
      .forEach((s) => {
        const f = ciclo.fase(s.fecha);
        const m = mejor[norm(s.ejercicio)];
        if (!f || !m) return;
        const a = (acc[f.nombre] ||= { suma: 0, n: 0 });
        a.suma += (e1rm(s.peso, s.reps) / m) * 100;
        a.n++;
      });
    return Object.keys(FASES).map((k) => ({ fase: k, pct: acc[k] ? acc[k].suma / acc[k].n : null, n: acc[k]?.n || 0 }));
  }, [series, ciclo]);

  return (
    <>
      <Tarjeta>
        <Titulo
          icon={Scale}
          extra={
            delta != null && (
              <span className={`inline-flex items-center gap-0.5 text-sm font-bold ${delta <= 0 ? "text-emerald-400" : "text-amber-300"}`}>
                {delta <= 0 ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
                {fmt(Math.abs(delta))} kg
              </span>
            )
          }
        >
          Peso promedio semanal
        </Titulo>
        {vals.length === 0 ? (
          <p className="text-sm text-zinc-500">Registrá tu peso en el check-in (idealmente 3 o más mañanas por semana) para ver la tendencia.</p>
        ) : (
          <>
            <div className="flex h-36 items-end gap-1.5">
              {semanas.map((s) => (
                <div key={s.lunes} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  {s.prom != null && <span className="text-[10px] font-semibold tabular-nums text-zinc-300">{fmt(s.prom)}</span>}
                  <div
                    className={`w-full rounded-t-md ${s.prom == null ? "bg-zinc-800/50" : s.lunes === semanas[semanas.length - 1].lunes ? "bg-emerald-400" : "bg-emerald-700"}`}
                    style={{ height: s.prom == null ? "4px" : `${12 + ((s.prom - min) / (max - min)) * 80}%` }}
                  />
                  <span className="text-[10px] text-zinc-500">{fechaCorta(s.lunes)}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              El promedio de la semana suaviza la retención de líquidos (sobre todo antes del período). Una baja de 0,25 a 0,5 kg por semana es un ritmo sostenible.
            </p>
          </>
        )}
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={Ruler}>Medidas</Titulo>
        {medidas.length === 0 ? (
          <p className="text-sm text-zinc-500">Cargá cintura y cadera cada 2 semanas desde el check-in. Cuando la balanza no se mueve, la cinta suele contar otra historia.</p>
        ) : (
          <ul className="divide-y divide-zinc-800">
            {medidas.map((m) => (
              <li key={m.fecha} className="flex items-center justify-between py-2 text-sm">
                <span className="text-zinc-500">{fechaCorta(m.fecha)}</span>
                <span className="tabular-nums text-zinc-200">
                  Cintura <b className="text-white">{m.cintura ? fmt(Number(m.cintura)) : "–"}</b> · Cadera <b className="text-white">{m.cadera ? fmt(Number(m.cadera)) : "–"}</b>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={HeartPulse} color="text-rose-400">
          Ciclo y rendimiento
        </Titulo>
        {!ciclo ? (
          <p className="text-sm text-zinc-500">Marcá “Estoy con el período” en el check-in y la app va a estimar tu fase, darte consejos y cruzarla con tu fuerza.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-zinc-400">
              Ciclo estimado de {ciclo.largo} días. Fuerza media por fase, en % de tu mejor marca de cada ejercicio:
            </p>
            <div className="space-y-2.5">
              {porFase.map((p) => (
                <div key={p.fase}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className={FASES[p.fase].texto}>{p.fase}</span>
                    <span className="tabular-nums text-zinc-300">{p.pct == null ? "sin datos" : `${fmt(p.pct, 0)} % · ${p.n} series`}</span>
                  </div>
                  <Barra pct={p.pct == null ? 0 : (p.pct - 60) * 2.5} color={FASES[p.fase].color} />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-500">Con pocas semanas de datos la diferencia puede ser casualidad. Usalo como guía, no como regla.</p>
          </>
        )}
      </Tarjeta>
    </>
  );
}

// ---------------------------------------------------------------------
function SeccionFuerza({ series, plan, prs, dias }) {
  const hoy = hoyISO();
  const lunes = (() => {
    const d = new Date();
    const dow = (d.getDay() + 6) % 7;
    return sumarDias(hoy, -dow);
  })();
  const hechas = {};
  series
    .filter((s) => s.fecha >= lunes && s.tipo !== "Calentamiento")
    .forEach((s) => {
      const m = s.musculo || musculoDe(s.ejercicio);
      hechas[m] = (hechas[m] || 0) + 1;
    });
  const planeadas = {};
  plan.dias.forEach((d) => d.ejercicios.forEach((e) => (planeadas[e.musculo] = (planeadas[e.musculo] || 0) + e.seriesTarget)));
  const musc = [...MUSCULOS, "Otros"].filter((m) => planeadas[m] || hechas[m]);

  const celdas = [];
  for (let i = 27; i >= 0; i--) {
    const f = sumarDias(hoy, -i);
    celdas.push({ f, n: series.filter((s) => s.fecha === f).length, extra: dias.has(f), dia: Number(f.slice(8)) });
  }
  const offset = (new Date(celdas[0].f + "T12:00").getDay() + 6) % 7;
  const entrenados = celdas.filter((c) => c.extra).length;
  const tono = (c) => (!c.extra ? "bg-zinc-800/60 text-zinc-500" : c.n === 0 ? "bg-sky-800 text-sky-100" : c.n < 10 ? "bg-emerald-700 text-emerald-50" : "bg-emerald-400 text-zinc-950");
  const listaPR = Object.values(prs)
    .map((p) => ({ ...p, e1rm: p.e1rm ?? e1rm(p.peso, p.reps) }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <>
      <Tarjeta>
        <Titulo icon={Dumbbell}>Series por músculo · esta semana</Titulo>
        <p className="mb-3 text-xs text-zinc-500">Meta para músculos prioritarios: 10 a 20 series efectivas por semana. La marca blanca es lo que tu plan programa.</p>
        <div className="space-y-2.5">
          {musc.map((m) => {
            const n = hechas[m] || 0;
            const p = planeadas[m] || 0;
            return (
              <div key={m}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-zinc-200">{m}</span>
                  <span className={`tabular-nums font-semibold ${n >= 10 ? "text-emerald-400" : "text-zinc-400"}`}>
                    {n}
                    <span className="font-normal text-zinc-500"> / {p}</span>
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-zinc-800">
                  <div className="absolute inset-y-0 rounded-full bg-emerald-500/15" style={{ left: "50%", width: "50%" }} />
                  <div className={`absolute inset-y-0 left-0 rounded-full ${n >= 10 ? "bg-emerald-400" : "bg-emerald-700"}`} style={{ width: `${Math.min(100, (n / 20) * 100)}%` }} />
                  {p > 0 && <div className="absolute -inset-y-0.5 w-0.5 bg-white" style={{ left: `${Math.min(100, (p / 20) * 100)}%` }} />}
                </div>
              </div>
            );
          })}
        </div>
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={CalendarDays} extra={<span className="text-sm font-semibold text-emerald-400">{entrenados}/28 días</span>}>
          Constancia
        </Titulo>
        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEM.map((d) => (
            <div key={d} className="text-center text-[11px] font-medium text-zinc-500">
              {d}
            </div>
          ))}
          {Array.from({ length: offset }).map((_, i) => (
            <div key={"v" + i} />
          ))}
          {celdas.map((c) => (
            <div key={c.f} className={`grid aspect-square place-items-center rounded-lg text-xs font-semibold tabular-nums ${tono(c)} ${c.f === hoy ? "ring-2 ring-white" : ""}`}>
              {c.dia}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-500">
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-zinc-800" /> Descanso</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-sky-800" /> Solo cardio</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-700" /> Sesión corta</span>
          <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-400" /> Sesión completa</span>
        </div>
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={Trophy} color="text-amber-400">Récords personales</Titulo>
        {listaPR.length === 0 ? (
          <p className="text-sm text-zinc-500">Registrá series efectivas para empezar tus récords. Se miden por 1RM estimado, así que más reps con el mismo peso también cuentan.</p>
        ) : (
          <ul className="divide-y divide-zinc-800">
            {listaPR.map((p) => (
              <li key={p.ejercicio} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm text-zinc-200">{p.ejercicio}</span>
                  <span className="text-xs text-zinc-500">1RM est. {fmt(p.e1rm)} kg · {fechaCorta(p.fecha)}</span>
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums text-amber-300">
                  {fmt(p.peso)} kg × {p.reps}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

// ---------------------------------------------------------------------
function SeccionLogros({ series, sesiones, bienestar, rachaInfo, dias }) {
  const hoy = hoyISO();
  const logros = calcularLogros({ series, sesiones, bienestar, rachaInfo, dias });
  const ganados = logros.filter((l) => l.ok).length;

  // Comparación: hace 4 semanas vs hoy
  const comp = [];
  const pAhora = promedioVentana(bienestar, sumarDias(hoy, -6), hoy, "pesoCorporal");
  const pAntes = promedioVentana(bienestar, sumarDias(hoy, -34), sumarDias(hoy, -28), "pesoCorporal");
  if (pAhora && pAntes) comp.push({ k: "Peso promedio", antes: `${fmt(pAntes)} kg`, ahora: `${fmt(pAhora)} kg`, bien: pAhora <= pAntes, dif: `${pAhora - pAntes > 0 ? "+" : ""}${fmt(pAhora - pAntes)} kg` });
  const medHoy = [...bienestar].reverse().find((b) => num(b.cintura, 0) > 0);
  const medAntes = [...bienestar].reverse().find((b) => num(b.cintura, 0) > 0 && b.fecha <= sumarDias(hoy, -24));
  if (medHoy && medAntes && medHoy !== medAntes)
    comp.push({ k: "Cintura", antes: `${fmt(Number(medAntes.cintura))} cm`, ahora: `${fmt(Number(medHoy.cintura))} cm`, bien: medHoy.cintura <= medAntes.cintura, dif: `${medHoy.cintura - medAntes.cintura > 0 ? "+" : ""}${fmt(medHoy.cintura - medAntes.cintura)} cm` });
  const mejorEn = (desde, hasta) => {
    const m = {};
    series
      .filter((s) => s.fecha >= desde && s.fecha <= hasta && s.tipo !== "Calentamiento")
      .forEach((s) => {
        const k = norm(s.ejercicio);
        m[k] = Math.max(m[k] || 0, e1rm(s.peso, s.reps));
      });
    return m;
  };
  const fA = mejorEn(sumarDias(hoy, -13), hoy);
  const fB = mejorEn(sumarDias(hoy, -41), sumarDias(hoy, -28));
  const comunes = Object.keys(fA).filter((k) => fB[k] > 0 && fA[k] > 0);
  if (comunes.length) {
    const pct = (comunes.reduce((a, k) => a + fA[k] / fB[k], 0) / comunes.length - 1) * 100;
    comp.push({ k: "Fuerza", antes: "base", ahora: `${pct >= 0 ? "+" : ""}${fmt(pct, 0)} %`, bien: pct >= 0, dif: `${comunes.length} ejercicios` });
  }
  let dAhora = 0;
  let dAntes = 0;
  dias.forEach((f) => {
    if (f > sumarDias(hoy, -28)) dAhora++;
    else if (f > sumarDias(hoy, -56)) dAntes++;
  });
  if (dAhora || dAntes) comp.push({ k: "Días entrenados (4 sem)", antes: String(dAntes), ahora: String(dAhora), bien: dAhora >= dAntes, dif: `${dAhora - dAntes >= 0 ? "+" : ""}${dAhora - dAntes}` });

  return (
    <>
      <Tarjeta>
        <Titulo icon={Scale}>Vos hace 4 semanas vs hoy</Titulo>
        {comp.length === 0 ? (
          <p className="text-sm text-zinc-500">Seguí registrando. En unas semanas vas a ver acá cuánto cambiaste.</p>
        ) : (
          <div className="space-y-2">
            {comp.map((c) => (
              <div key={c.k} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl bg-zinc-950 px-3 py-2.5">
                <span className="text-sm text-zinc-300">{c.k}</span>
                <span className="text-right text-sm tabular-nums text-zinc-500">
                  {c.antes} → <b className="text-white">{c.ahora}</b>
                </span>
                <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${c.bien ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-800 text-zinc-400"}`}>{c.dif}</span>
              </div>
            ))}
          </div>
        )}
      </Tarjeta>

      <Tarjeta>
        <Titulo icon={Award} color="text-amber-400" extra={<span className="text-sm font-semibold text-amber-300">{ganados}/{logros.length}</span>}>
          Logros
        </Titulo>
        <div className="grid grid-cols-2 gap-2">
          {logros.map((l) => (
            <div key={l.id} className={`rounded-xl border p-3 ${l.ok ? "border-amber-500/40 bg-amber-500/10" : "border-zinc-800 bg-zinc-950"}`}>
              <div className="flex items-start gap-1.5">
                {l.ok ? <Award size={16} className="shrink-0 text-amber-400" /> : <Lock size={14} className="shrink-0 text-zinc-600" />}
                <span className={`text-sm font-bold leading-tight ${l.ok ? "text-amber-200" : "text-zinc-400"}`}>{l.titulo}</span>
              </div>
              <div className="mt-1 text-xs text-zinc-500">{l.desc}</div>
              {!l.ok && l.meta > 1 && (
                <div className="mt-2">
                  <Barra pct={(l.progreso / l.meta) * 100} color="bg-amber-500" alto="h-1" />
                  <div className="mt-1 text-[11px] tabular-nums text-zinc-500">
                    {l.progreso}/{l.meta}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Tarjeta>
    </>
  );
}
