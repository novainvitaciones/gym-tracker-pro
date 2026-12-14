// =====================================================================
//  Pestaña IA / SYNC
// =====================================================================
import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Copy, Check, Upload, Link2, Download, Database, Smartphone, RefreshCw, History } from "lucide-react";
import { Tarjeta, Titulo, Opcion, Plegable, IndicadorSync } from "./ui.jsx";
import { vibrar, hoyISO, usePersistente, LS, aCSV, leer, escribir, difDias } from "./lib.js";
import { construirPrompt, limpiarJSON, validarPlan, resumenHistorial } from "./plan.js";

// Entrega un archivo por la vía que el navegador permita
async function entregarArchivo(nombre, texto, mime) {
  try {
    const file = new File([texto], nombre, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: nombre });
      return "Compartido";
    }
  } catch (e) {
    if (e && e.name === "AbortError") return null;
  }
  try {
    if (window.claude && window.claude.use) {
      const d = await Promise.race([window.claude.use("downloads"), new Promise((r) => setTimeout(() => r(null), 5000))]);
      if (d) {
        await d.save({ filename: nombre, data: texto });
        return "Descargado";
      }
    }
  } catch {
    /* rechazado: seguimos */
  }
  if (!window.claude) {
    const url = URL.createObjectURL(new Blob([texto], { type: mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return "Descargado";
  }
  await navigator.clipboard.writeText(texto);
  return "Copiado al portapapeles";
}

const COL_SERIES = ["fecha", "hora", "plan", "dia", "ejercicio", "musculo", "maquina", "tipo", "peso", "reps", "rpe", "e1rm", "numSerie", "semanaBloque", "esPR"];
const COL_BIEN = ["fecha", "pesoCorporal", "pasos", "proteina", "periodo", "energia", "cintura", "cadera", "notas"];

export default function IASync({ plan, setPlan, setDiaIdx, irAEntrenar, sync, syncInfo, bienestar, series, bloque, setBloque }) {
  const hoy = hoyISO();
  const semana = Math.floor(Math.max(0, difDias(bloque.inicio, hoy)) / 7) + 1;
  const totalSem = plan.semanasBloque || 5;
  const [form, setForm] = usePersistente(LS.ia, () => ({}));
  const f = {
    dias: 3,
    minutos: 60,
    peso: [...bienestar].reverse().find((b) => b.pesoCorporal)?.pesoCorporal || "",
    objetivo: "Tonificar y bajar grasa",
    enfasis: "Glúteos, piernas y espalda",
    semanas: 5,
    lesiones: "",
    historial: true,
    ...form,
  };
  const setF = (k, v) => setForm({ ...f, [k]: v });
  const [prompt, setPrompt] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const [urlTmp, setUrlTmp] = useState(syncInfo.urlLocal);
  const [aviso, setAviso] = useState("");
  const [respaldo, setRespaldo] = useState("");
  const [instalar, setInstalar] = useState(null);
  const areaPrompt = useRef(null);

  useEffect(() => {
    const h = (e) => {
      e.preventDefault();
      setInstalar(e);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  const avisar = (t) => {
    setAviso(t);
    setTimeout(() => setAviso(""), 3000);
  };

  async function generar() {
    vibrar(40);
    const historial = f.historial ? resumenHistorial(series, hoy) : "";
    const p = construirPrompt(f, { historial, planActual: plan, rotar: semana >= totalSem });
    setPrompt(p);
    try {
      await navigator.clipboard.writeText(p);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
      setTimeout(() => {
        areaPrompt.current?.focus();
        areaPrompt.current?.select();
      }, 50);
    }
  }

  function importar() {
    vibrar(40);
    setError("");
    try {
      const nuevo = validarPlan(JSON.parse(limpiarJSON(json)));
      setPlan(nuevo);
      setDiaIdx(0);
      setBloque({ inicio: hoy });
      sync("guardarPlan", { plan: nuevo, fecha: hoy });
      setJson("");
      irAEntrenar();
    } catch (e) {
      setError(e instanceof SyntaxError ? "El texto no es JSON válido. Fijate que esté completo, de la primera { a la última }." : e.message);
      vibrar([80, 60, 80]);
    }
  }

  async function exportar(tipo) {
    vibrar(40);
    try {
      const csv = tipo === "series" ? aCSV(series, COL_SERIES) : aCSV(bienestar, COL_BIEN);
      const r = await entregarArchivo(`gym-tracker-${tipo}-${hoy}.csv`, "﻿" + csv, "text/csv");
      if (r) avisar(r);
    } catch {
      avisar("No se pudo exportar en este navegador.");
    }
  }

  async function copiarRespaldo() {
    vibrar(40);
    const datos = {};
    Object.entries(LS).forEach(([, k]) => {
      if (k !== LS.cola) datos[k] = leer(k, null);
    });
    const txt = JSON.stringify({ app: "gym-tracker-pro", version: 2, fecha: hoy, datos });
    try {
      await navigator.clipboard.writeText(txt);
      avisar("Respaldo copiado. Pegalo en una nota o mandátelo por WhatsApp.");
    } catch {
      setRespaldo(txt);
      avisar("Copialo a mano desde el cuadro de abajo.");
    }
  }

  function restaurar() {
    try {
      const o = JSON.parse(respaldo.trim());
      if (o.app !== "gym-tracker-pro" || !o.datos) throw new Error();
      Object.entries(o.datos).forEach(([k, v]) => v != null && escribir(k, v));
      location.reload();
    } catch {
      avisar("Ese texto no es un respaldo válido.");
    }
  }

  const sel = (k, opciones) => (
    <div className={`grid gap-2 ${opciones.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {opciones.map(([v, l]) => (
        <Opcion key={String(v)} activo={f[k] === v} onClick={() => setF(k, v)} className="text-xs">
          {l}
        </Opcion>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black text-white">IA / Sync</h1>
        <p className="text-sm text-zinc-400">Armá tu rutina con una IA, importala y guardá tus datos.</p>
      </header>

      {aviso && <div className="fixed inset-x-4 top-[max(64px,calc(env(safe-area-inset-top)+56px))] z-50 rounded-xl bg-white p-3 text-center text-sm font-semibold text-zinc-950 shadow-xl">{aviso}</div>}

      <Tarjeta className="space-y-3">
        <Titulo icon={RefreshCw} extra={<span className="text-xs text-zinc-500">Semana {Math.min(semana, 99)} de {totalSem}</span>}>
          Bloque actual
        </Titulo>
        <p className="text-sm text-zinc-400">
          <b className="text-zinc-200">{plan.nombrePlan}</b>. Cada {totalSem} semanas la última es de descarga y después conviene rotar ejercicios para no estancarte ni aburrirte.
          {semana >= totalSem && <span className="text-emerald-300"> Ya te toca generar el próximo bloque: el prompt incluye la rotación.</span>}
        </p>
        <button
          onClick={() => {
            vibrar(40);
            setBloque({ inicio: hoy });
            avisar("Bloque reiniciado: hoy es la semana 1.");
          }}
          className="min-h-[44px] w-full rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-200"
        >
          Empezar bloque de nuevo desde hoy
        </button>
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <Titulo icon={Sparkles}>Generador de prompt</Titulo>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">Días por semana</span>
          {sel("dias", [[3, "3 días"], [4, "4 días"], [5, "5 días"]])}
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">Objetivo</span>
          {sel("objetivo", [["Tonificar y bajar grasa", "Tonificar y bajar grasa"], ["Hipertrofia", "Hipertrofia"], ["Fuerza máxima", "Fuerza máxima"], ["Definición/Mantenimiento", "Mantenimiento"]])}
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">Énfasis</span>
          {sel("enfasis", [["Glúteos, piernas y espalda", "Glúteos, piernas y espalda"], ["Equilibrado", "Todo el cuerpo"]])}
        </div>
        <Plegable titulo="Más opciones" resumen={`${f.minutos} min · bloque ${f.semanas} sem${f.peso ? ` · ${f.peso} kg` : ""}`}>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">Minutos por sesión</span>
            {sel("minutos", [[45, "45"], [60, "60"], [75, "75"]])}
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">Semanas por bloque</span>
            {sel("semanas", [[4, "4"], [5, "5"], [6, "6"]])}
          </div>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">Peso actual (kg)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={f.peso}
              onChange={(e) => setF("peso", e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-white outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-zinc-400">Lesiones o precauciones</span>
            <textarea
              rows={2}
              value={f.lesiones}
              onChange={(e) => setF("lesiones", e.target.value)}
              placeholder="Ej. molestia en rodilla derecha"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-base text-white outline-none focus:border-emerald-500"
            />
          </label>
        </Plegable>
        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3">
          <input type="checkbox" checked={f.historial} onChange={(e) => setF("historial", e.target.checked)} className="h-5 w-5 accent-emerald-500" />
          <span className="flex items-center gap-1.5 text-sm text-zinc-200">
            <History size={15} className="text-zinc-400" /> Incluir mis cargas y RPE de las últimas 5 semanas
          </span>
        </label>
        <button onClick={generar} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 font-bold text-zinc-950 active:bg-emerald-400">
          {copiado ? <Check size={20} /> : <Copy size={20} />} {copiado ? "Prompt copiado" : "Generar y copiar prompt"}
        </button>
        {prompt && (
          <div>
            {!copiado && <p className="mb-1.5 text-xs text-amber-300">Si no se copió solo, mantené apretado el texto y elegí Copiar.</p>}
            <textarea ref={areaPrompt} readOnly value={prompt} rows={7} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-300 outline-none" />
          </div>
        )}
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <Titulo icon={Upload}>Importar rutina (JSON)</Titulo>
        <textarea
          value={json}
          onChange={(e) => {
            setJson(e.target.value);
            setError("");
          }}
          rows={5}
          placeholder={"Pegá acá la respuesta de la IA.\nSe limpian solos los ```json del principio y del final."}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-white outline-none focus:border-emerald-500"
        />
        {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
        <button
          onClick={importar}
          disabled={!json.trim()}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 font-bold text-zinc-950 active:bg-emerald-400 disabled:opacity-40"
        >
          <Upload size={20} /> Importar y entrenar
        </button>
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <Titulo icon={Download}>Exportar y respaldo</Titulo>
        <p className="text-sm text-zinc-400">Sin configurar nada: exportá a CSV y abrilo en Google Sheets o Excel (Archivo › Importar).</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => exportar("series")} className="min-h-[48px] rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-100 active:bg-zinc-700">
            CSV de series
          </button>
          <button onClick={() => exportar("checkins")} className="min-h-[48px] rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-100 active:bg-zinc-700">
            CSV de check-ins
          </button>
        </div>
        <Plegable titulo="Respaldo completo" resumen="para cambiar de teléfono o navegador">
          <button onClick={copiarRespaldo} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-100">
            <Database size={16} /> Copiar respaldo
          </button>
          <textarea
            value={respaldo}
            onChange={(e) => setRespaldo(e.target.value)}
            rows={3}
            placeholder="Para restaurar, pegá acá un respaldo"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-white outline-none"
          />
          <button onClick={restaurar} disabled={!respaldo.trim()} className="min-h-[48px] w-full rounded-xl border border-amber-500/40 text-sm font-semibold text-amber-300 disabled:opacity-40">
            Restaurar (reemplaza los datos de este dispositivo)
          </button>
        </Plegable>
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <Titulo icon={Link2} extra={<IndicadorSync estado={syncInfo.estado} url={syncInfo.url} pendientes={syncInfo.pendientes} />}>
          Google Sheets
        </Titulo>
        {syncInfo.desdeCodigo ? (
          <p className="break-all text-sm text-zinc-400">URL configurada en el código.</p>
        ) : (
          <Plegable titulo={syncInfo.url ? "URL configurada" : "Opcional: conectar Apps Script"} resumen={syncInfo.url ? "" : "sin conectar"}>
            <p className="text-sm text-zinc-400">
              Pegá la URL del Web App (termina en <code className="text-zinc-200">/exec</code>). Funciona cuando la app está publicada en tu propio hosting.
            </p>
            <input
              value={urlTmp}
              onChange={(e) => setUrlTmp(e.target.value)}
              placeholder="https://script.google.com/macros/s/…/exec"
              className="min-h-[48px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-base text-white outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => {
                vibrar(40);
                syncInfo.setUrlLocal(urlTmp.trim());
                avisar(urlTmp.trim() ? "URL guardada" : "Sincronización desactivada");
              }}
              className="min-h-[48px] w-full rounded-xl bg-zinc-800 font-semibold text-zinc-100"
            >
              Guardar URL
            </button>
          </Plegable>
        )}
        {syncInfo.url && syncInfo.pendientes > 0 && (
          <button onClick={syncInfo.reintentar} className="min-h-[48px] w-full rounded-xl border border-amber-500/40 font-semibold text-amber-300">
            Reintentar envío ({syncInfo.pendientes} en cola)
          </button>
        )}
      </Tarjeta>

      <Tarjeta className="space-y-2">
        <Titulo icon={Smartphone}>Instalar como app</Titulo>
        {instalar ? (
          <button
            onClick={async () => {
              instalar.prompt();
              await instalar.userChoice;
              setInstalar(null);
            }}
            className="min-h-[48px] w-full rounded-xl bg-emerald-500 font-bold text-zinc-950"
          >
            Instalar Gym Tracker Pro
          </button>
        ) : (
          <p className="text-sm text-zinc-400">
            Abrí la app desde tu hosting y en el navegador elegí <b className="text-zinc-200">Agregar a pantalla de inicio</b> (iPhone: botón Compartir; Android: menú ⋮). Funciona sin señal adentro del gimnasio.
          </p>
        )}
      </Tarjeta>
    </div>
  );
}
