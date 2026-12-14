// =====================================================================
//  Pestaña ENTRENAR
// =====================================================================
import React, { useState, useEffect, useRef, useMemo } from "react";
import confetti from "canvas-confetti";
import {
  ListChecks, X, Image as ImageIcon, Trophy, Check, Info, Wrench, ChevronRight, Zap, Repeat,
  TrendingUp, HeartPulse, Shuffle, Feather, Flame, RefreshCw,
} from "lucide-react";
import { Tarjeta, Paso, FilaSerie, Temporizador, Plegable, Opcion } from "./ui.jsx";
import {
  vibrar, hoyISO, norm, uid, num, fmt, e1rm, rangoReps, sugerencia, musculoDe, difDias, FASES, sumarDias,
} from "./lib.js";
import { CARDIO_FINAL } from "./plan.js";

const RPE_INFO = {
  6: "Muy cómodo · 4+ en reserva",
  7: "Moderado · 3 en reserva",
  8: "Exigente · 2 en reserva",
  9: "Muy duro · 1 en reserva",
  10: "Máximo · 0 en reserva",
};
const TIPOS = ["Calentamiento", "Efectiva", "Al fallo"];

export default function Entrenar(props) {
  const {
    plan, diaIdx, setDiaIdx, series, setSeries, maquinas, setMaquinas, prs, setPrs,
    sesiones, setSesiones, bloque, ciclo, rachaInfo, metas, sync, irAIA,
  } = props;
  const hoy = hoyISO();
  const diaBase = plan.dias[diaIdx] || plan.dias[0];
  const sesionHoy = sesiones[hoy] || {};
  const flojo = !!sesionHoy.modoFlojo;

  // Semana del bloque y descarga
  const semana = Math.floor(Math.max(0, difDias(bloque.inicio, hoy)) / 7) + 1;
  const totalSem = plan.semanasBloque || 5;
  const descarga = semana === totalSem;
  const bloqueTerminado = semana > totalSem;

  // Ejercicios del día según modo
  const ejercicios = useMemo(() => {
    let lista = diaBase.ejercicios;
    if (flojo) lista = lista.slice(0, 3).map((e) => ({ ...e, seriesTarget: 2, descansoSegundos: Math.min(e.descansoSegundos, 75) }));
    else if (descarga) lista = lista.map((e) => ({ ...e, seriesTarget: Math.max(1, Math.ceil(e.seriesTarget / 2)) }));
    return lista;
  }, [diaBase, flojo, descarga]);

  const seriesHoy = useMemo(() => series.filter((s) => s.fecha === hoy), [series, hoy]);
  const cuentaHoy = (e) => seriesHoy.filter((s) => s.tipo !== "Calentamiento" && [norm(e.nombre), norm(e.alternativa)].includes(norm(s.ejercicio))).length;

  const [sel, setSel] = useState(0);
  const [nombre, setNombre] = useState(ejercicios[0]?.nombre || "");
  const [maquina, setMaquina] = useState("");
  const [tipo, setTipo] = useState("Efectiva");
  const [peso, setPeso] = useState(20);
  const [reps, setReps] = useState(10);
  const [rpe, setRpe] = useState(8);
  const [verRutina, setVerRutina] = useState(false);
  const [banner, setBanner] = useState(null);
  const [disparo, setDisparo] = useState(null);
  const maquinaGuardada = useRef("");

  const ejSel = ejercicios[sel];
  const ejPlan =
    ejSel && [norm(ejSel.nombre), norm(ejSel.alternativa)].includes(norm(nombre))
      ? ejSel
      : ejercicios.find((e) => norm(e.nombre) === norm(nombre)) || null;
  const usandoAlternativa = ejPlan && norm(nombre) === norm(ejPlan.alternativa) && norm(nombre) !== norm(ejPlan.nombre);
  const sug = useMemo(
    () => (nombre ? sugerencia(series, nombre, ejPlan?.repsTarget, hoy, descarga && !flojo) : null),
    [series, nombre, ejPlan, hoy, descarga, flojo]
  );

  useEffect(() => {
    elegir(0, ejercicios[0]?.nombre || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diaIdx, plan, flojo]);

  function elegir(i, n) {
    setSel(i);
    setNombre(n);
    autocompletar(n, ejercicios[i]);
  }

  function autocompletar(n, ep) {
    const k = norm(n);
    const m = maquinas[k] ?? (ep && norm(ep.nombre) === k ? ep.maquina : "") ?? "";
    setMaquina(m || "");
    maquinaGuardada.current = maquinas[k] ?? "";
    setTipo("Efectiva");
    const deHoy = [...series].reverse().find((s) => s.fecha === hoy && norm(s.ejercicio) === k);
    const s = sugerencia(series, n, ep?.repsTarget, hoy, descarga && !flojo);
    const ultima = [...series].reverse().find((x) => norm(x.ejercicio) === k);
    if (deHoy) {
      setPeso(deHoy.peso);
      setReps(deHoy.reps);
    } else if (s) {
      setPeso(s.peso);
      setReps(s.reps);
    } else if (ultima) {
      setPeso(ultima.peso);
      setReps(ultima.reps);
    } else if (ep) {
      setReps(rangoReps(ep.repsTarget)[1]);
    }
    setRpe(ep?.rpeTarget ? Math.min(10, Math.max(6, Math.round(ep.rpeTarget))) : 8);
  }

  function guardarMaquina() {
    const k = norm(nombre);
    const m = maquina.trim();
    if (!k || m === (maquinaGuardada.current || "")) return;
    maquinaGuardada.current = m;
    setMaquinas((prev) => ({ ...prev, [k]: m }));
    sync("guardarMaquina", { ejercicio: nombre.trim(), maquina: m, fecha: hoy });
  }

  function marcarSesion(cambios, enviar = true) {
    const nuevo = { ...(sesiones[hoy] || {}), ...cambios };
    setSesiones((x) => ({ ...x, [hoy]: nuevo }));
    if (enviar) sync("guardarSesion", { fecha: hoy, flojo: !!nuevo.flojo, cardio: !!nuevo.cardio, dia: diaBase.nombreDia });
  }

  const numSerieEj = seriesHoy.filter((s) => norm(s.ejercicio) === norm(nombre)).length + 1;

  function registrar() {
    const n = nombre.trim();
    if (!n) return;
    vibrar(40);
    guardarMaquina();
    const k = norm(n);
    const p = Math.max(0, num(peso, 0));
    const r = Math.max(0, Math.round(num(reps, 0)));
    const est = e1rm(p, r);
    const prev = prs[k];
    const prevE = prev ? prev.e1rm ?? e1rm(prev.peso, prev.reps) : 0;
    let esPR = false;
    if (tipo !== "Calentamiento" && est > 0 && est > prevE + 0.01) {
      esPR = !!prev; // la primera marca es la línea base
      setPrs((x) => ({ ...x, [k]: { ejercicio: n, peso: p, reps: r, e1rm: Math.round(est * 10) / 10, fecha: hoy } }));
    }
    const s = {
      id: uid(),
      fecha: hoy,
      hora: new Date().toISOString(),
      plan: plan.nombrePlan,
      dia: diaBase.nombreDia,
      ejercicio: n,
      musculo: ejPlan?.musculo || musculoDe(n),
      maquina: maquina.trim(),
      tipo,
      peso: p,
      reps: r,
      rpe,
      e1rm: Math.round(est * 10) / 10,
      numSerie: numSerieEj,
      semanaBloque: semana,
      esPR,
    };
    setSeries((x) => [...x, s]);
    sync("guardarSerie", s);
    if (flojo && !sesionHoy.flojo) marcarSesion({ flojo: true });
    setDisparo({ segundos: ejPlan?.descansoSegundos || 90, t: Date.now() });

    // ¿Terminó el ejercicio? Pasar solo al siguiente pendiente
    if (ejPlan && tipo !== "Calentamiento" && cuentaHoy(ejPlan) + 1 >= ejPlan.seriesTarget) {
      const sig = ejercicios.findIndex((e, i) => i !== sel && cuentaHoy(e) < e.seriesTarget);
      if (sig > -1) setTimeout(() => elegir(sig, ejercicios[sig].nombre), 900);
    }

    if (esPR) {
      vibrar([60, 60, 120]);
      const masPeso = p > prev.peso;
      setBanner({
        ejercicio: n,
        detalle: masPeso ? `${fmt(p)} kg × ${r} (antes ${fmt(prev.peso)} kg × ${prev.reps})` : `${r} reps con ${fmt(p)} kg, más que nunca`,
        e1rm: est,
      });
      try {
        confetti({ particleCount: 140, spread: 80, origin: { y: 0.2 }, colors: ["#34d399", "#10b981", "#fbbf24", "#f59e0b", "#ffffff"] });
      } catch {
        /* sin canvas */
      }
      setTimeout(() => setBanner(null), 4500);
    }
  }

  const imgUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${nombre} técnica correcta Smart Fit`)}`;
  const pr = prs[norm(nombre)];
  const hechosN = ejercicios.filter((e) => cuentaHoy(e) >= 1).length;
  const todoHecho = ejercicios.length > 0 && ejercicios.every((e) => cuentaHoy(e) >= e.seriesTarget);
  const difSug = sug && (Number(peso) !== sug.peso || Number(reps) !== sug.reps);
  const fase = ciclo?.hoy;

  return (
    <div className="space-y-4">
      {banner && (
        <div className="fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 animate-[bajar_.4s_ease-out] rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 p-4 text-zinc-950 shadow-2xl shadow-amber-500/30">
          <div className="flex items-center gap-3">
            <Trophy size={28} className="shrink-0 animate-bounce" />
            <div className="min-w-0">
              <div className="text-base font-black tracking-tight">¡NUEVO RÉCORD PERSONAL!</div>
              <div className="truncate text-sm font-semibold">{banner.ejercicio}</div>
              <div className="truncate text-sm">{banner.detalle}</div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-emerald-400">{plan.nombrePlan}</div>
          <h1 className="text-2xl font-black leading-tight text-white">{diaBase.nombreDia}</h1>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            <span className={`rounded-md px-2 py-0.5 font-semibold ${descarga ? "bg-sky-500/15 text-sky-300" : "bg-zinc-800 text-zinc-300"}`}>
              {bloqueTerminado ? "Bloque terminado" : descarga ? `Semana ${semana} · Descarga` : `Semana ${semana} de ${totalSem}`}
            </span>
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-300">
              Esta semana {rachaInfo.estaSemana}/{metas.diasSemana}
            </span>
            {rachaInfo.racha > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                <Flame size={12} /> {rachaInfo.racha} sem
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => {
            vibrar(40);
            setVerRutina(true);
          }}
          className="flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm font-semibold text-zinc-100 active:bg-zinc-800"
        >
          <ListChecks size={18} className="text-emerald-400" /> Rutina
        </button>
      </header>

      {bloqueTerminado && (
        <button onClick={irAIA} className="flex w-full items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-left">
          <RefreshCw size={22} className="shrink-0 text-emerald-400" />
          <span className="min-w-0 flex-1 text-sm text-emerald-100">
            <b>Completaste el bloque de {totalSem} semanas.</b> Es momento de rotar ejercicios para seguir progresando.
          </span>
          <ChevronRight size={18} className="text-emerald-400" />
        </button>
      )}

      {fase && (
        <div className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2.5">
          <HeartPulse size={18} className={`mt-0.5 shrink-0 ${FASES[fase.nombre].texto}`} />
          <p className="text-sm leading-snug text-zinc-300">
            <b className={FASES[fase.nombre].texto}>Fase {fase.nombre.toLowerCase()} · día {fase.dia}.</b> {FASES[fase.nombre].tip}
          </p>
        </div>
      )}

      {/* Días + modo flojo */}
      <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4">
        {plan.dias.map((d, i) => (
          <button
            key={i}
            onClick={() => {
              vibrar(40);
              setDiaIdx(i);
            }}
            className={`min-h-[48px] shrink-0 snap-start rounded-xl px-4 text-sm font-semibold ${i === diaIdx ? "bg-emerald-500 text-zinc-950" : "border border-zinc-800 bg-zinc-900 text-zinc-300"}`}
          >
            {d.nombreDia.split("·")[0].trim() || `Día ${i + 1}`}
          </button>
        ))}
        <button
          onClick={() => {
            vibrar(40);
            marcarSesion({ modoFlojo: !flojo }, false);
          }}
          className={`flex min-h-[48px] shrink-0 snap-start items-center gap-1.5 rounded-xl px-4 text-sm font-semibold ${flojo ? "bg-sky-400 text-zinc-950" : "border border-dashed border-zinc-700 text-zinc-300"}`}
        >
          <Feather size={16} /> Día flojo
        </button>
      </div>
      {flojo && (
        <p className="-mt-2 rounded-xl bg-sky-500/10 px-3 py-2 text-sm text-sky-200">
          Versión de 20 minutos: 3 ejercicios × 2 series. Cuenta igual para tu racha.
        </p>
      )}

      {/* Ejercicios */}
      <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4">
        {ejercicios.map((e, i) => {
          const n = cuentaHoy(e);
          const completo = n >= e.seriesTarget;
          const activo = i === sel;
          return (
            <button
              key={e.nombre + i}
              onClick={() => {
                vibrar(40);
                elegir(i, e.nombre);
              }}
              className={`flex min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-sm ${
                activo
                  ? "bg-white font-semibold text-zinc-950"
                  : completo
                  ? "bg-emerald-500/15 text-emerald-300 line-through decoration-emerald-400/70"
                  : n > 0
                  ? "border border-emerald-500/40 bg-zinc-900 text-zinc-200"
                  : "border border-zinc-800 bg-zinc-900 text-zinc-300"
              }`}
            >
              {completo && <Check size={14} className={activo ? "text-emerald-600" : "text-emerald-400"} />}
              {e.nombre}
              {n > 0 && !completo && <span className="text-xs text-emerald-400">{n}/{e.seriesTarget}</span>}
            </button>
          );
        })}
      </div>

      {/* Guía del ejercicio */}
      <Tarjeta>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-snug text-white">{nombre || "Nuevo ejercicio"}</h2>
            {usandoAlternativa && <div className="text-xs text-sky-300">Alternativa de {ejPlan.nombre}</div>}
          </div>
          {pr && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
              <Trophy size={13} /> {fmt(pr.peso)}×{pr.reps}
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["Series", ejPlan?.seriesTarget ?? "–"],
            ["Reps", ejPlan?.repsTarget ?? "–"],
            ["RPE", ejPlan?.rpeTarget ?? "–"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-zinc-950 p-2.5 text-center">
              <div className="text-xl font-black tabular-nums text-white">{v}</div>
              <div className="text-[11px] font-medium text-zinc-500">{k}</div>
            </div>
          ))}
        </div>

        {sug && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
            <TrendingUp size={18} className="mt-0.5 shrink-0 text-emerald-400" />
            <div className="min-w-0 text-sm">
              <div className="font-bold text-emerald-300">
                Hoy: {fmt(sug.peso)} kg × {sug.reps}
              </div>
              <div className="text-emerald-50/80">{sug.motivo}</div>
            </div>
          </div>
        )}

        <Plegable titulo="Técnica y postura" abierto={!sug}>
          <p className="flex gap-2 text-sm leading-relaxed text-amber-50/90">
            <Info size={16} className="mt-0.5 shrink-0 text-amber-400" />
            {ejPlan?.notasTecnicas || "Ejercicio fuera del plan. Bajá en 2–3 segundos, mantené la espalda apoyada y usá todo el recorrido sin rebotes."}
          </p>
          <a
            href={imgUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => vibrar(40)}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-100 active:bg-zinc-700"
          >
            <ImageIcon size={18} className="text-amber-400" /> Ver imagen
          </a>
        </Plegable>

        {ejPlan?.alternativa && (
          <button
            onClick={() => {
              vibrar(40);
              const n = usandoAlternativa ? ejPlan.nombre : ejPlan.alternativa;
              setNombre(n);
              autocompletar(n, ejPlan);
            }}
            className="mt-2 flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-zinc-800 px-3 text-left text-sm text-zinc-300 active:bg-zinc-800"
          >
            <Shuffle size={16} className="shrink-0 text-sky-400" />
            <span className="min-w-0 truncate">
              {usandoAlternativa ? `Volver a ${ejPlan.nombre}` : `¿Máquina ocupada? Hacé ${ejPlan.alternativa}`}
            </span>
          </button>
        )}
      </Tarjeta>

      <Temporizador sugerido={ejPlan?.descansoSegundos} disparo={disparo} />

      {/* Registro */}
      <Tarjeta className="space-y-3">
        <label className="block">
          <span className="sr-only">Ejercicio</span>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onBlur={() => autocompletar(nombre, ejPlan)}
            placeholder="Escribí un ejercicio"
            className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base font-semibold text-white outline-none focus:border-emerald-500"
          />
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Paso
            label="Carga (kg)"
            valor={peso}
            menos="−2,5"
            mas="+2,5"
            step="0.5"
            onChange={setPeso}
            onMenos={() => {
              vibrar(40);
              setPeso((p) => Math.max(0, +(num(p, 0) - 2.5).toFixed(2)));
            }}
            onMas={() => {
              vibrar(40);
              setPeso((p) => +(num(p, 0) + 2.5).toFixed(2));
            }}
          />
          <Paso
            label="Repeticiones"
            valor={reps}
            menos="−1"
            mas="+1"
            step="1"
            inputMode="numeric"
            onChange={setReps}
            onMenos={() => {
              vibrar(40);
              setReps((r) => Math.max(0, num(r, 0) - 1));
            }}
            onMas={() => {
              vibrar(40);
              setReps((r) => num(r, 0) + 1);
            }}
          />
        </div>

        {difSug && (
          <button
            onClick={() => {
              vibrar(40);
              setPeso(sug.peso);
              setReps(sug.reps);
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 text-sm font-semibold text-emerald-300"
          >
            <Repeat size={16} /> Usar sugerida ({fmt(sug.peso)} × {sug.reps})
          </button>
        )}

        <Plegable titulo="Detalles" resumen={`${tipo} · RPE ${rpe}${maquina ? ` · Máq ${maquina}` : ""}`}>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-400">
              <Wrench size={12} /> Máquina # (se recuerda para la próxima)
            </span>
            <input
              value={maquina}
              onChange={(e) => setMaquina(e.target.value)}
              onBlur={guardarMaquina}
              placeholder="Ej. 12"
              className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base font-bold text-amber-300 outline-none focus:border-amber-500"
            />
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {TIPOS.map((t) => (
              <Opcion key={t} activo={tipo === t} onClick={() => setTipo(t)} tono={t === "Al fallo" ? "rose" : "emerald"} className="text-xs">
                {t}
              </Opcion>
            ))}
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">RPE (esfuerzo)</span>
              <span className="text-right text-xs font-semibold text-amber-300">{RPE_INFO[rpe]}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[6, 7, 8, 9, 10].map((v) => (
                <Opcion key={v} activo={rpe === v} onClick={() => setRpe(v)} tono={v >= 9 ? "amber" : "emerald"} className="!text-lg !font-black">
                  {v}
                </Opcion>
              ))}
            </div>
          </div>
        </Plegable>

        <button
          onClick={registrar}
          disabled={!nombre.trim()}
          className="flex min-h-[64px] w-full flex-col items-center justify-center rounded-2xl bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/20 active:scale-[.98] active:bg-emerald-400 disabled:opacity-40"
        >
          <span className="text-lg font-black tracking-wide">REGISTRAR SERIE #{numSerieEj}</span>
          <span className="text-xs font-semibold opacity-75">
            {fmt(num(peso, 0))} kg × {num(reps, 0)} · {tipo} · RPE {rpe}
          </span>
        </button>
      </Tarjeta>

      {/* Cardio final */}
      <Tarjeta className={todoHecho ? "border-emerald-500/40" : ""}>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={!!sesionHoy.cardio}
            onChange={(e) => {
              vibrar(40);
              marcarSesion({ cardio: e.target.checked });
            }}
            className="mt-0.5 h-6 w-6 shrink-0 accent-emerald-500"
          />
          <span className="text-sm">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <Zap size={16} className="text-amber-400" /> Cardio final
              {todoHecho && <span className="rounded bg-emerald-500/15 px-1.5 text-xs font-semibold text-emerald-300">¡Te toca!</span>}
            </span>
            <span className="text-zinc-400">{CARDIO_FINAL}</span>
          </span>
        </label>
      </Tarjeta>

      {/* Historial en vivo */}
      <section>
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h3 className="text-sm font-semibold text-zinc-300">
            Hoy · {hechosN}/{ejercicios.length} ejercicios
          </h3>
          <span className="text-xs text-zinc-500">deslizá para borrar</span>
        </div>
        {seriesHoy.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
            Todavía no registraste series hoy. La primera es la que más cuesta.
          </p>
        ) : (
          <ul className="space-y-2">
            {[...seriesHoy].reverse().map((s, i) => (
              <FilaSerie key={s.id} s={s} n={seriesHoy.length - i} onEliminar={() => setSeries((x) => x.filter((y) => y.id !== s.id))} />
            ))}
          </ul>
        )}
      </section>

      {verRutina && (
        <ModalRutina
          titulo={diaBase.nombreDia}
          plan={plan}
          ejercicios={ejercicios}
          cuentaHoy={cuentaHoy}
          maquinas={maquinas}
          onClose={() => setVerRutina(false)}
          onElegir={(i) => {
            elegir(i, ejercicios[i].nombre);
            setVerRutina(false);
          }}
        />
      )}
    </div>
  );
}

function ModalRutina({ titulo, plan, ejercicios, cuentaHoy, maquinas, onClose, onElegir }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  const listos = ejercicios.filter((e) => cuentaHoy(e) >= e.seriesTarget).length;
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-zinc-950" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <div className="truncate text-xs text-emerald-400">{plan.nombrePlan}</div>
          <h2 className="truncate text-xl font-black text-white">{titulo}</h2>
          <div className="text-xs text-zinc-500">
            {listos} de {ejercicios.length} completos
          </div>
        </div>
        <button onClick={onClose} className="grid min-h-[48px] min-w-[48px] place-items-center rounded-xl bg-zinc-900 text-zinc-200" aria-label="Cerrar">
          <X size={22} />
        </button>
      </div>
      <div className="h-1 bg-zinc-900">
        <div className="h-full bg-emerald-500" style={{ width: `${ejercicios.length ? (listos / ejercicios.length) * 100 : 0}%` }} />
      </div>
      <ol className="flex-1 space-y-3 overflow-y-auto p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        {ejercicios.map((e, i) => {
          const n = cuentaHoy(e);
          const hecho = n >= e.seriesTarget;
          const maq = maquinas[norm(e.nombre)] || e.maquina;
          return (
            <li key={i}>
              <button onClick={() => onElegir(i)} className={`w-full rounded-2xl border p-4 text-left ${hecho ? "border-emerald-500/40 bg-emerald-500/5" : "border-zinc-800 bg-zinc-900"}`}>
                <div className="flex items-start gap-3">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${hecho ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-300"}`}>
                    {hecho ? <Check size={16} /> : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`font-bold ${hecho ? "text-emerald-300 line-through decoration-emerald-400/60" : "text-white"}`}>{e.nombre}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-200">
                        {e.seriesTarget} × {e.repsTarget}
                      </span>
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-200">RPE {e.rpeTarget}</span>
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-200">{e.descansoSegundos}s</span>
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-400">{e.musculo}</span>
                      {maq && <span className="rounded-md bg-amber-500/15 px-2 py-1 text-amber-300">Máq {maq}</span>}
                      <span className={`rounded-md px-2 py-1 ${n ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-800 text-zinc-400"}`}>
                        {n}/{e.seriesTarget} series
                      </span>
                    </div>
                    {e.notasTecnicas && <p className="mt-2 text-sm leading-relaxed text-zinc-400">{e.notasTecnicas}</p>}
                    {e.alternativa && <p className="mt-1 text-xs text-sky-300">Alternativa: {e.alternativa}</p>}
                  </div>
                  <ChevronRight size={18} className="mt-1 shrink-0 text-zinc-600" />
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
