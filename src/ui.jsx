// =====================================================================
//  Componentes reutilizables
// =====================================================================
import React, { useState, useEffect, useRef } from "react";
import { Trash2, Trophy, Cloud, CloudOff, HardDrive, Loader2, Play, Pause, RotateCcw, Timer, ChevronDown } from "lucide-react";
import { vibrar, mmss, fmt } from "./lib.js";

export const Tarjeta = ({ className = "", children }) => (
  <section className={`rounded-2xl border border-zinc-800 bg-zinc-900 p-4 ${className}`}>{children}</section>
);

export const Titulo = ({ icon: Icon, color = "text-emerald-400", children, extra }) => (
  <div className="mb-3 flex items-center justify-between gap-2">
    <h2 className="flex min-w-0 items-center gap-2 font-bold text-white">
      {Icon && <Icon size={18} className={`shrink-0 ${color}`} />}
      <span className="truncate">{children}</span>
    </h2>
    {extra}
  </div>
);

export function Plegable({ titulo, abierto: inicial = false, children, resumen }) {
  const [abierto, setAbierto] = useState(inicial);
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60">
      <button
        onClick={() => {
          vibrar(20);
          setAbierto(!abierto);
        }}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3 text-left text-sm font-semibold text-zinc-300"
        aria-expanded={abierto}
      >
        <span className="min-w-0 truncate">
          {titulo}
          {!abierto && resumen && <span className="ml-2 font-normal text-zinc-500">{resumen}</span>}
        </span>
        <ChevronDown size={18} className={`shrink-0 transition-transform ${abierto ? "rotate-180" : ""}`} />
      </button>
      {abierto && <div className="space-y-3 px-3 pb-3">{children}</div>}
    </div>
  );
}

export function Opcion({ activo, onClick, children, tono = "emerald", className = "" }) {
  const on = tono === "amber" ? "bg-amber-500 text-zinc-950" : tono === "rose" ? "bg-rose-500 text-white" : "bg-emerald-500 text-zinc-950";
  return (
    <button
      type="button"
      onClick={() => {
        vibrar(40);
        onClick();
      }}
      className={`min-h-[48px] rounded-xl px-2 text-sm font-semibold ${activo ? on : "bg-zinc-800 text-zinc-300 active:bg-zinc-700"} ${className}`}
    >
      {children}
    </button>
  );
}

export function Paso({ label, valor, onMenos, onMas, menos, mas, onChange, step, inputMode = "decimal" }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-xs font-medium text-zinc-400">{label}</div>
      <div className="flex items-stretch gap-1.5">
        <button onClick={onMenos} className="min-h-[52px] min-w-[56px] rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-200 active:bg-zinc-700" aria-label={`${label} ${menos}`}>
          {menos}
        </button>
        <input
          type="number"
          inputMode={inputMode}
          step={step}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[52px] w-full min-w-0 rounded-xl border border-zinc-800 bg-zinc-950 text-center text-2xl font-black tabular-nums text-white outline-none focus:border-emerald-500"
        />
        <button onClick={onMas} className="min-h-[52px] min-w-[56px] rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-200 active:bg-zinc-700" aria-label={`${label} ${mas}`}>
          {mas}
        </button>
      </div>
    </div>
  );
}

export const Barra = ({ pct, color = "bg-emerald-500", alto = "h-2" }) => (
  <div className={`${alto} overflow-hidden rounded-full bg-zinc-800`}>
    <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
  </div>
);

export function IndicadorSync({ estado, url, pendientes }) {
  let icon = <HardDrive size={14} />;
  let txt = "Guardado local";
  let cls = "text-zinc-400 border-zinc-800";
  if (url && estado === "enviando") {
    icon = <Loader2 size={14} className="animate-spin" />;
    txt = "Sincronizando…";
    cls = "text-zinc-300 border-zinc-700";
  } else if (url && estado === "sync" && !pendientes) {
    icon = <Cloud size={14} />;
    txt = "Sincronizado";
    cls = "text-emerald-400 border-emerald-500/30";
  } else if (url && pendientes > 0) {
    icon = <CloudOff size={14} />;
    txt = `Local · ${pendientes} en cola`;
    cls = "text-amber-400 border-amber-500/30";
  }
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-zinc-900 px-2.5 py-1 text-xs ${cls}`}>
      {icon}
      {txt}
    </span>
  );
}

// Fila de serie con deslizar para eliminar
export function FilaSerie({ s, n, onEliminar }) {
  const [dx, setDx] = useState(0);
  const ini = useRef(null);
  const tipoCls = s.tipo === "Calentamiento" ? "bg-zinc-800 text-zinc-300" : s.tipo === "Al fallo" ? "bg-rose-500/15 text-rose-300" : "bg-emerald-500/15 text-emerald-300";
  return (
    <li className="relative overflow-hidden rounded-xl">
      <div className="absolute inset-0 flex items-center justify-end bg-rose-600/80 pr-4 text-sm font-semibold text-white">
        <Trash2 size={18} className="mr-1" /> Borrar
      </div>
      <div
        className="relative flex min-h-[56px] items-center gap-3 border border-zinc-800 bg-zinc-900 px-3 py-2"
        style={{ transform: `translateX(${dx}px)`, transition: ini.current == null ? "transform 200ms" : "none" }}
        onTouchStart={(e) => (ini.current = e.touches[0].clientX)}
        onTouchMove={(e) => ini.current != null && setDx(Math.min(0, e.touches[0].clientX - ini.current))}
        onTouchEnd={() => {
          ini.current = null;
          if (dx < -110) {
            vibrar(40);
            onEliminar();
          }
          setDx(0);
        }}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-zinc-800 text-sm font-bold text-zinc-300">{n}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-white">
            {s.ejercicio}
            {s.esPR && <Trophy size={14} className="ml-1.5 inline text-amber-400" />}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
            <span className="font-semibold tabular-nums text-zinc-200">
              {fmt(s.peso)} kg × {s.reps}
            </span>
            <span>RPE {s.rpe}</span>
            {s.maquina && <span>Máq {s.maquina}</span>}
            {s.tipo !== "Efectiva" && <span className={`rounded px-1.5 py-0.5 ${tipoCls}`}>{s.tipo}</span>}
          </div>
        </div>
        <button
          onClick={() => {
            vibrar(40);
            onEliminar();
          }}
          className="grid min-h-[48px] min-w-[44px] place-items-center rounded-lg text-zinc-500 active:text-rose-400"
          aria-label="Borrar serie"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </li>
  );
}

// Temporizador de descanso compacto
export function Temporizador({ sugerido, disparo }) {
  const [total, setTotal] = useState(sugerido || 90);
  const [restante, setRestante] = useState(sugerido || 90);
  const [corriendo, setCorriendo] = useState(false);
  const finRef = useRef(null);

  const arrancar = (s) => {
    setTotal(s);
    setRestante(s);
    finRef.current = Date.now() + s * 1000;
    setCorriendo(true);
  };

  useEffect(() => {
    if (!corriendo) {
      setTotal(sugerido || 90);
      setRestante(sugerido || 90);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sugerido]);

  useEffect(() => {
    if (disparo) arrancar(disparo.segundos);
  }, [disparo]);

  useEffect(() => {
    if (!corriendo) return undefined;
    const id = setInterval(() => {
      const r = Math.max(0, Math.round((finRef.current - Date.now()) / 1000));
      setRestante(r);
      if (r <= 0) {
        setCorriendo(false);
        vibrar([300, 120, 300, 120, 300]);
      }
    }, 250);
    return () => clearInterval(id);
  }, [corriendo]);

  const toggle = () => {
    vibrar(40);
    if (corriendo) setCorriendo(false);
    else arrancar(restante > 0 ? restante : total);
  };
  const presets = [...new Set([60, 90, 120, sugerido].filter(Boolean))].sort((a, b) => a - b);

  return (
    <Tarjeta className="!p-3">
      <div className="flex items-center gap-3">
        <Timer size={20} className={`shrink-0 ${corriendo ? "text-emerald-400" : "text-zinc-500"}`} />
        <div className={`flex-1 text-4xl font-black tabular-nums tracking-tight ${restante === 0 ? "text-amber-400" : corriendo ? "text-white" : "text-zinc-400"}`}>
          {mmss(restante)}
        </div>
        <button onClick={toggle} className="grid min-h-[52px] min-w-[52px] place-items-center rounded-2xl bg-emerald-500 text-zinc-950 active:bg-emerald-400" aria-label={corriendo ? "Pausar" : "Iniciar"}>
          {corriendo ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button
          onClick={() => {
            vibrar(40);
            setCorriendo(false);
            setRestante(total);
          }}
          className="grid min-h-[52px] min-w-[52px] place-items-center rounded-2xl bg-zinc-800 text-zinc-200 active:bg-zinc-700"
          aria-label="Reiniciar"
        >
          <RotateCcw size={20} />
        </button>
      </div>
      <div className="mt-2.5">
        <Barra pct={total ? (restante / total) * 100 : 0} alto="h-1.5" />
      </div>
      <div className="mt-2.5 flex gap-2">
        {presets.map((s) => (
          <button
            key={s}
            onClick={() => {
              vibrar(40);
              arrancar(s);
            }}
            className={`min-h-[44px] flex-1 rounded-xl text-sm font-semibold ${s === sugerido ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40" : "bg-zinc-800 text-zinc-300"}`}
          >
            {s}s
          </button>
        ))}
      </div>
    </Tarjeta>
  );
}
