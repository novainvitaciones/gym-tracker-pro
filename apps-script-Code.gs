/**
 * Receptor de Gym Tracker Pro para Google Sheets.
 * Pega este código en Extensiones > Apps Script de tu hoja y publícalo como Web App.
 */
const HOJAS = {
  guardarSerie:     ['Series',     ['enviadoEn','fecha','hora','plan','dia','ejercicio','musculo','maquina','tipo','peso','reps','rpe','e1rm','numSerie','semanaBloque','esPR','id']],
  guardarMaquina:   ['Maquinas',   ['enviadoEn','fecha','ejercicio','maquina']],
  guardarBienestar: ['Bienestar',  ['enviadoEn','fecha','pesoCorporal','pasos','proteina','periodo','energia','cintura','cadera','notas','hora']],
  guardarSesion:    ['Sesiones',   ['enviadoEn','fecha','dia','flojo','cardio']],
  guardarPlan:      ['Planes',     ['enviadoEn','fecha','nombrePlan','dia','ejercicio','musculo','maquina','seriesTarget','repsTarget','rpeTarget','descansoSegundos','alternativa','notasTecnicas']],
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const conf = HOJAS[d.accion];
    if (!conf) return salida({ ok: false, error: 'accion desconocida' });
    const hoja = obtenerHoja(conf[0], conf[1]);

    if (d.accion === 'guardarPlan') {
      // Una fila por ejercicio del plan
      const filas = [];
      d.plan.dias.forEach(dia => dia.ejercicios.forEach(ej => filas.push([
        d.enviadoEn, d.fecha, d.plan.nombrePlan, dia.nombreDia, ej.nombre, ej.musculo, ej.maquina,
        ej.seriesTarget, ej.repsTarget, ej.rpeTarget, ej.descansoSegundos, ej.alternativa, ej.notasTecnicas,
      ])));
      if (filas.length) hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
    } else if (d.accion === 'guardarMaquina') {
      // Actualiza la fila del ejercicio si ya existe; si no, la agrega
      const datos = hoja.getDataRange().getValues();
      const i = datos.findIndex((r, n) => n > 0 && String(r[2]).toLowerCase() === String(d.ejercicio).toLowerCase());
      const fila = conf[1].map(k => d[k] ?? '');
      if (i > 0) hoja.getRange(i + 1, 1, 1, fila.length).setValues([fila]);
      else hoja.appendRow(fila);
    } else if (d.accion === 'guardarBienestar' || d.accion === 'guardarSesion') {
      // Un registro por día: si ya existe la fecha, se actualiza
      const datos = hoja.getDataRange().getValues();
      const fila = conf[1].map(k => d[k] ?? '');
      const i = datos.findIndex((r, n) => n > 0 && String(r[1]).slice(0, 10) === d.fecha);
      if (i > 0) hoja.getRange(i + 1, 1, 1, fila.length).setValues([fila]);
      else hoja.appendRow(fila);
    } else {
      hoja.appendRow(conf[1].map(k => d[k] ?? ''));
    }
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function obtenerHoja(nombre, encabezados) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    h.appendRow(encabezados);
    h.setFrozenRows(1);
  }
  return h;
}

function salida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
