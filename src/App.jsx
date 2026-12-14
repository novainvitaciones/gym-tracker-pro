// =====================================================================
//  Gym Tracker Pro v2 · SPA local-first (React + Tailwind + Lucide)
// =====================================================================

// URL del Web App de Google Apps Script (termina en /exec).
// Vacía ("") = la app trabaja solo en local y no hace ningún fetch.
// También se puede pegar desde la pestaña "IA / Sync" sin tocar el código.
export const URL_API_SHEETS = "";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Dumbbell, LineChart, Sparkles } from "lucide-react";
import { IndicadorSync } from "./ui.jsx";
import Entrenar from "./Entrenar.jsx";
import Progreso from "./Progreso.jsx";
import IASync from "./IASync.jsx";
import { LS, leer, escribir, usePersistente, vibrar, hoyISO, infoCiclo, diasEntrenados, rachaSemanal } from "./lib.js";
import { PLAN_EJEMPLO, normalizarPlan } from "./plan.js";

// ---------------------------------------------------------------------
//  Sincronización silenciosa con Google Sheets (con cola offline)
// ---------------------------------------------------------------------
function useSync() {
  const [urlLocal, setUrlLocal] = usePersistente(LS.url, "");
  const [estado, setEstado] = useState("local"); // local | enviando | sync | pendiente
  const [pendientes, setPendientes] = useState(() => leer(LS.cola, []).length);
  const url = (URL_API_SHEETS || urlLocal || "").trim();
  const enviandoRef = useRef(false);

  const vaciarCola = useCallback(async () => {
    if (!url || enviandoRef.current) return;
    let cola = leer(LS.cola, []);
    if (!cola.length) return;
    enviandoRef.current = true;
    setEstado("enviando");
    while (cola.length) {
      try {
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(cola[0]),
        });
        cola = cola.slice(1);
        escribir(LS.cola, cola);
        setPendientes(cola.length);
      } catch {
        break; // sin señal o bloqueado: queda en cola
      }
    }
    enviandoRef.current = false;
    setEstado(cola.length ? "pendiente" : "sync");
  }, [url]);

  const sync = useCallback(
    (accion, datos) => {
      setEstado("local");
      if (!url) return;
      const cola = [...leer(LS.cola, []), { accion, ...datos, enviadoEn: new Date().toISOString() }];
      escribir(LS.cola, cola);
      setPendientes(cola.length);
      vaciarCola();
    },
    [url, vaciarCola]
  );

  useEffect(() => {
    vaciarCola();
    const on = () => vaciarCola();
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [vaciarCola]);

  return { sync, estado, pendientes, url, urlLocal, setUrlLocal, reintentar: vaciarCola, desdeCodigo: !!URL_API_SHEETS };
}

// ---------------------------------------------------------------------
//  App principal
// ---------------------------------------------------------------------
export default function App() {
  const hoy = hoyISO();
  const [tab, setTab] = useState("entrenar");
  const [planGuardado, setPlan] = usePersistente(LS.plan, PLAN_EJEMPLO);
  const [diaIdx, setDiaIdx] = usePersistente(LS.dia, 0);
  const [series, setSeries] = usePersistente(LS.series, []);
  const [maquinas, setMaquinas] = usePersistente(LS.maquinas, {});
  const [prs, setPrs] = usePersistente(LS.prs, {});
  const [bienestar, setBienestar] = usePersistente(LS.bienestar, []);
  const [sesiones, setSesiones] = usePersistente(LS.sesiones, {});
  const [metas, setMetas] = usePersistente(LS.metas, { diasSemana: 3, pasos: 8000, proteinaGkg: 1.6 });
  const [bloque, setBloque] = usePersistente(LS.bloque, () => ({ inicio: leer(LS.series, [])[0]?.fecha || hoy }));
  const syncInfo = useSync();

  // El plan de ejemplo de la v1 se reemplaza por el nuevo; los planes importados se conservan
  const plan = useMemo(
    () => (planGuardado?.nombrePlan === "Plan de ejemplo · Hipertrofia 3 días" ? PLAN_EJEMPLO : normalizarPlan(planGuardado)),
    [planGuardado]
  );
  const dIdx = Math.min(Math.max(0, diaIdx), plan.dias.length - 1);
  const ciclo = useMemo(() => infoCiclo(bienestar, hoy), [bienestar, hoy]);
  const dias = useMemo(() => diasEntrenados(series, sesiones), [series, sesiones]);
  const rachaInfo = useMemo(() => rachaSemanal(dias, metas.diasSemana, hoy), [dias, metas.diasSemana, hoy]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  const comun = { plan, series, bienestar, sesiones, metas, rachaInfo, dias, ciclo, prs, sync: syncInfo.sync };
  const tabs = [
    { id: "entrenar", label: "Entrenar", Icon: Dumbbell },
    { id: "progreso", label: "Progreso", Icon: LineChart },
    { id: "ia", label: "IA / Sync", Icon: Sparkles },
  ];

  return (
    <div className="min-h-screen select-none bg-zinc-950 text-zinc-100">
      <div className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/90 px-4 pb-2 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-black tracking-tight text-white">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500 text-zinc-950">
              <Dumbbell size={16} />
            </span>
            Gym Tracker Pro
          </span>
          <IndicadorSync estado={syncInfo.estado} url={syncInfo.url} pendientes={syncInfo.pendientes} />
        </div>
      </div>

      <main className="mx-auto max-w-xl px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-4">
        {tab === "entrenar" && (
          <Entrenar
            {...comun}
            diaIdx={dIdx}
            setDiaIdx={setDiaIdx}
            setSeries={setSeries}
            maquinas={maquinas}
            setMaquinas={setMaquinas}
            setPrs={setPrs}
            setSesiones={setSesiones}
            bloque={bloque}
            irAIA={() => setTab("ia")}
          />
        )}
        {tab === "progreso" && <Progreso {...comun} setBienestar={setBienestar} setMetas={setMetas} />}
        {tab === "ia" && (
          <IASync
            {...comun}
            setPlan={setPlan}
            setDiaIdx={setDiaIdx}
            irAEntrenar={() => setTab("entrenar")}
            syncInfo={syncInfo}
            bloque={bloque}
            setBloque={setBloque}
          />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-xl grid-cols-3">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                vibrar(40);
                setTab(id);
              }}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-semibold ${tab === id ? "text-emerald-400" : "text-zinc-500"}`}
              aria-current={tab === id ? "page" : undefined}
            >
              <Icon size={22} strokeWidth={tab === id ? 2.5 : 2} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
