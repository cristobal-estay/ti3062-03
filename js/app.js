/* ==========================================================================
   Sistema de gestión, planificación y automatización del informe — TI3062
   Todo el contenido se obtiene de los datos (state). El código solo define
   la estructura de los módulos, formularios y cálculos.
   ========================================================================== */
'use strict';

const DATA_URL = 'data/proyecto-03.json';     // archivo de datos del repositorio
const DB_NAME = 'ti3062-gestion';
const DB_STORE = 'kv';
const DB_KEY = 'proyecto';

/* ---------- Estructura vacía del proyecto ---------- */
const EMPTY = () => ({
  proyecto: {
    estudiante: '', nn: '', titulo: '', caso: '', institucion: '', asignatura: '', carrera: '', docente: '', sede: '',
    urlSistema: '', urlRepo: '', urlApp: '', introduccion: '', alcance: '', conclusiones: '', referencias: []
  },
  hitos: [], tareas: [],
  problematica: { contexto: '', procesos: [], necesidades: [], actores: [], caracteristicas: [], dependencias: [], limitaciones: [] },
  requerimientos: [], proveedores: [],
  seleccion: { proveedor: '', justificacion: '', requerimientos: '', gobiernoTI: '' },
  componentes: [], controles: [],
  infraestructura: { region: '', zona: '', justificacionZona: '', topologia: [], reglasSG: [], disponibilidad: [] },
  bitacora: [], evidencias: [], pruebas: [], hallazgos: [], cia: [], riesgos: [], gobiernoTI: [], mejoras: [],
  // Registros de la aplicación del caso, leídos desde bd-03 (MariaDB) a través de la API de web-03
  clinica: { origen: '', generado: '', consultado: '', clientes: [], mascotas: [] },
  // Estado en vivo de la infraestructura, leído de la API de EC2 por web-03 (rol del laboratorio)
  aws: { generado: '', consultado: '', instancias: [], securityGroups: [], vpcs: [], subredes: [], tablasRutas: [], volumenes: [], snapshots: [] }
});

/* ---------- Opciones de las listas desplegables ---------- */
const OPT = {
  rol: ['Administración', 'Desarrollo', 'Auditoría'],
  estadoTarea: ['Pendiente', 'En curso', 'Completada', 'Bloqueada'],
  tipoReq: ['RF', 'RNF'],
  catReq: ['Funcional', 'Seguridad', 'Disponibilidad', 'Rendimiento'],
  capa: ['Identidad', 'Red', 'Aplicación', 'Proveedor'],
  estadoControl: ['Planificado', 'En implementación', 'Implementado', 'Heredado', 'No implementado'],
  estadoPrueba: ['Pendiente', 'Aprobada', 'Fallida'],
  claseHallazgo: ['Falla', 'Desviación', 'Comportamiento esperado', 'Riesgo'],
  nivel: ['Alto', 'Medio', 'Bajo'],
  prob: ['Alta', 'Media', 'Baja'],
  seccionEv: ['Planificación', 'Implementación', 'Validación', 'Evaluación'],
  eje: ['Identidad', 'Acceso', 'Monitoreo', 'Continuidad', 'Respaldo'],
  estadoMejora: ['Propuesta', 'En curso', 'Implementada'],
  estadoDisp: ['Planificado', 'Implementado'],
  tipoLim: ['Técnica', 'Normativa', 'Presupuesto', 'Operacional', 'Externa'],
  tipoComp: ['Usuarios', 'Roles', 'Endpoint', 'API', 'Base de datos', 'Almacenamiento', 'Proveedor'],
  dimension: ['Confidencialidad', 'Integridad', 'Disponibilidad'],
  catBit: ['Gestión', 'Red', 'Instancias', 'Base de datos', 'Aplicación', 'Hardening', 'Disponibilidad', 'Validación', 'Mejora']
};

/* ---------- Definición de campos ---------- */
const F = (k, l, t = 'text', extra = {}) => ({ k, l, t, ...extra });
const SEL = (k, l, opts, extra = {}) => F(k, l, 'select', { opts, ...extra });
const REF = (k, l, src, extra = {}) => F(k, l, 'ref', { src, ...extra });

/* ---------- Colecciones (tablas editables) ---------- */
const C = {
  hitos: {
    path: 'hitos', title: 'Hitos', item: 'hito', idKey: 'id',
    cols: ['id', 'nombre', 'inicio', 'termino'],
    fields: [F('id', 'ID (H1, H2…)'), F('nombre', 'Nombre'), F('descripcion', 'Descripción', 'textarea', { wide: 1 }),
      F('inicio', 'Fecha de inicio', 'date'), F('termino', 'Fecha de término', 'date')]
  },
  tareas: {
    path: 'tareas', title: 'Tareas', item: 'tarea', idKey: 'id',
    cols: ['id', 'hito', 'nombre', 'rol', 'responsable', 'inicio', 'termino', 'dependencia', 'estado'],
    fields: [F('id', 'ID (T01…)'), REF('hito', 'Hito', 'hitos'), F('nombre', 'Tarea', 'text', { wide: 1 }),
      SEL('rol', 'Rol responsable', OPT.rol), F('responsable', 'Responsable'),
      F('inicio', 'Fecha de inicio', 'date'), F('termino', 'Fecha de término', 'date'),
      REF('dependencia', 'Dependencia (IDs separados por coma)', 'tareas'), SEL('estado', 'Estado', OPT.estadoTarea)]
  },
  actores: {
    path: 'problematica.actores', title: 'Actores', item: 'actor',
    cols: ['nombre', 'descripcion', 'impacto'],
    fields: [F('nombre', 'Actor'), F('descripcion', 'Rol / interés', 'textarea', { wide: 1 }), F('impacto', 'Impacto del problema sobre este actor', 'textarea', { wide: 1 })]
  },
  caracteristicas: {
    path: 'problematica.caracteristicas', title: 'Características clave (3 a 5)', item: 'característica', idKey: 'id',
    cols: ['id', 'titulo', 'descripcion', 'decision'],
    fields: [F('id', 'ID (C1…)'), F('titulo', 'Característica'), F('descripcion', 'Descripción técnica', 'textarea', { wide: 1 }),
      F('decision', 'Decisión de diseño asociada', 'textarea', { wide: 1 })]
  },
  dependencias: {
    path: 'problematica.dependencias', title: 'Dependencias y componentes críticos', item: 'dependencia',
    cols: ['nombre', 'descripcion', 'impacto'],
    fields: [F('nombre', 'Dependencia'), F('descripcion', 'Descripción', 'textarea', { wide: 1 }), F('impacto', 'Impacto en la arquitectura', 'textarea', { wide: 1 })]
  },
  limitaciones: {
    path: 'problematica.limitaciones', title: 'Limitaciones técnicas y normativas', item: 'limitación',
    cols: ['tipo', 'descripcion', 'impacto'],
    fields: [SEL('tipo', 'Tipo', OPT.tipoLim), F('descripcion', 'Limitación', 'textarea', { wide: 1 }), F('impacto', 'Impacto en la arquitectura', 'textarea', { wide: 1 })]
  },
  requerimientos: {
    path: 'requerimientos', title: 'Requerimientos funcionales y no funcionales', item: 'requerimiento', idKey: 'id',
    cols: ['id', 'tipo', 'categoria', 'descripcion', 'controles'],
    fields: [F('id', 'ID (RF-01 / RNF-01)'), SEL('tipo', 'Tipo', OPT.tipoReq), SEL('categoria', 'Categoría', OPT.catReq),
      F('descripcion', 'Descripción', 'textarea', { wide: 1 }), F('criterio', 'Criterio de aceptación (medible)', 'textarea', { wide: 1 }),
      REF('controles', 'Controles NIST asociados (separados por coma)', 'controles')]
  },
  proveedores: {
    path: 'proveedores', title: 'Proveedores comparados', item: 'proveedor', idKey: 'nombre',
    cols: ['nombre', 'servicio', 'costoMensual', 'fuente'],
    fields: [F('nombre', 'Proveedor'), F('servicio', 'Servicio equivalente', 'textarea', { wide: 1 }),
      F('seguridad', 'Seguridad y cumplimiento', 'textarea', { wide: 1 }), F('disponibilidad', 'Disponibilidad / redundancia', 'textarea', { wide: 1 }),
      F('costoMensual', 'Costo mensual estimado'), F('fuente', 'Fuente del costo (calculadora oficial + enlace)', 'textarea'),
      F('beneficios', 'Beneficios', 'textarea'), F('limitaciones', 'Limitaciones', 'textarea'), F('riesgos', 'Riesgos', 'textarea', { wide: 1 })]
  },
  componentes: {
    path: 'componentes', title: 'Componentes con control de acceso', item: 'componente',
    cols: ['nombre', 'tipo', 'controlAcceso', 'rolProtector'],
    fields: [F('nombre', 'Componente'), SEL('tipo', 'Tipo', OPT.tipoComp), F('controlAcceso', 'Control de acceso aplicado', 'textarea', { wide: 1 }),
      F('rolProtector', 'Rol protector (qué protege y de qué)', 'textarea', { wide: 1 })]
  },
  controles: {
    path: 'controles', title: 'Controles NIST SP 800-53 Rev. 5', item: 'control', idKey: 'codigo',
    cols: ['codigo', 'nombre', 'capa', 'requerimiento', 'estado'],
    fields: [F('codigo', 'Código (ej. AC-6)'), F('nombre', 'Nombre del control'), F('riesgo', 'Riesgo mitigado', 'textarea', { wide: 1 }),
      F('punto', 'Punto de aplicación', 'textarea', { wide: 1 }), SEL('capa', 'Capa', OPT.capa),
      REF('requerimiento', 'Requerimiento asociado', 'requerimientos'), F('justificacion', 'Justificación NIST', 'textarea', { wide: 1 }),
      F('impacto', 'Impacto en la seguridad', 'textarea', { wide: 1 }), SEL('estado', 'Estado', OPT.estadoControl)]
  },
  topologia: {
    path: 'infraestructura.topologia', title: 'Topología y direccionamiento', item: 'componente',
    cols: ['componente', 'valor', 'proposito'],
    fields: [F('componente', 'Componente'), F('valor', 'Valor / configuración', 'textarea', { wide: 1 }), F('proposito', 'Propósito', 'textarea', { wide: 1 })]
  },
  reglasSG: {
    path: 'infraestructura.reglasSG', title: 'Reglas de Security Groups', item: 'regla',
    cols: ['sg', 'puerto', 'protocolo', 'origen', 'proposito'],
    fields: [F('sg', 'Security Group'), F('puerto', 'Puerto'), F('protocolo', 'Protocolo'), F('origen', 'Origen'), F('proposito', 'Propósito', 'textarea', { wide: 1 })]
  },
  disponibilidad: {
    path: 'infraestructura.disponibilidad', title: 'Disponibilidad y respaldo', item: 'acción',
    cols: ['accion', 'detalle', 'estado'],
    fields: [F('accion', 'Acción'), F('detalle', 'Detalle', 'textarea', { wide: 1 }), SEL('estado', 'Estado', OPT.estadoDisp)]
  },
  bitacora: {
    path: 'bitacora', title: 'Bitácora de implementación', item: 'registro',
    cols: ['fecha', 'categoria', 'configuracion', 'rol', 'tarea', 'control', 'evidencia'],
    fields: [F('fecha', 'Fecha', 'date'), SEL('categoria', 'Categoría', OPT.catBit), F('configuracion', 'Configuración realizada', 'textarea', { wide: 1 }),
      F('comando', 'Comando o archivo aplicado', 'textarea', { wide: 1, mono: 1 }), F('responsable', 'Responsable'), SEL('rol', 'Rol', OPT.rol),
      REF('tarea', 'Tarea', 'tareas'), REF('control', 'Control NIST', 'controles'), F('justificacion', 'Justificación breve', 'textarea', { wide: 1 }),
      REF('evidencia', 'Evidencia (ID)', 'evidencias')]
  },
  evidencias: {
    path: 'evidencias', title: 'Evidencias', item: 'evidencia', idKey: 'id',
    cols: ['imagen', 'id', 'titulo', 'seccion', 'referencia'],
    fields: [F('id', 'ID (E01…)'), F('titulo', 'Título'), SEL('seccion', 'Sección del documento', OPT.seccionEv),
      F('referencia', 'Referencia (tarea / control / prueba)'), F('descripcion', 'Descripción', 'textarea', { wide: 1 }),
      F('analisis', 'Análisis: qué demuestra', 'textarea', { wide: 1 }), F('imagen', 'Captura', 'image', { wide: 1 })]
  },
  pruebas: {
    path: 'pruebas', title: 'Pruebas de validación', item: 'prueba', idKey: 'id',
    cols: ['id', 'nombre', 'esperado', 'obtenido', 'estado', 'control'],
    fields: [F('id', 'ID (P1…)'), F('nombre', 'Prueba'), F('objetivo', 'Objetivo', 'textarea', { wide: 1 }),
      F('comando', 'Comando ejecutado', 'textarea', { wide: 1, mono: 1 }), F('esperado', 'Resultado esperado', 'textarea'),
      F('obtenido', 'Resultado obtenido', 'textarea'), SEL('estado', 'Estado', OPT.estadoPrueba),
      REF('control', 'Control NIST asociado', 'controles'), REF('requerimiento', 'Requerimiento', 'requerimientos'),
      REF('evidencia', 'Evidencia (ID)', 'evidencias'), F('interpretacion', 'Interpretación del resultado', 'textarea', { wide: 1 })]
  },
  hallazgos: {
    path: 'hallazgos', title: 'Hallazgos técnicos', item: 'hallazgo', idKey: 'id',
    cols: ['id', 'clase', 'descripcion', 'requerimiento', 'control'],
    fields: [F('id', 'ID (HZ-01…)'), SEL('clase', 'Clasificación', OPT.claseHallazgo), F('descripcion', 'Descripción', 'textarea', { wide: 1 }),
      REF('requerimiento', 'RF / RNF vinculado', 'requerimientos'), REF('control', 'Control NIST vinculado', 'controles'),
      F('riesgo', 'Riesgo asociado', 'textarea'), F('impacto', 'Impacto', 'textarea'), F('correccion', 'Corrección o mejora', 'textarea', { wide: 1 })]
  },
  cia: {
    path: 'cia', title: 'Análisis CIA', item: 'dimensión',
    cols: ['dimension', 'controles', 'pruebas', 'analisis'],
    fields: [SEL('dimension', 'Dimensión', OPT.dimension), REF('controles', 'Controles que la protegen', 'controles'),
      REF('pruebas', 'Pruebas que lo verifican', 'pruebas'), F('analisis', 'Análisis', 'textarea', { wide: 1 }),
      F('impacto', 'Impacto operativo si falla', 'textarea', { wide: 1 })]
  },
  riesgos: {
    path: 'riesgos', title: 'Riesgos residuales', item: 'riesgo', idKey: 'id',
    cols: ['id', 'descripcion', 'probabilidad', 'impacto', 'nivel'],
    fields: [F('id', 'ID (RR-01…)'), F('descripcion', 'Riesgo residual', 'textarea', { wide: 1 }), SEL('probabilidad', 'Probabilidad', OPT.prob),
      SEL('impacto', 'Impacto', OPT.nivel), SEL('nivel', 'Nivel de riesgo', OPT.nivel),
      F('continuidad', 'Impacto en la continuidad del servicio', 'textarea', { wide: 1 }), F('tratamiento', 'Tratamiento', 'textarea', { wide: 1 })]
  },
  gobiernoTI: {
    path: 'gobiernoTI', title: 'Coherencia con Gobierno TI', item: 'eje',
    cols: ['eje', 'implementado', 'brecha'],
    fields: [SEL('eje', 'Eje', OPT.eje), F('implementado', 'Qué se implementó', 'textarea', { wide: 1 }), F('evidencia', 'Evidencia / prueba'),
      F('referencia', 'Referencia (COBIT / NIST / normativa)'), F('brecha', 'Brecha', 'textarea', { wide: 1 })]
  },
  mejoras: {
    path: 'mejoras', title: 'Acciones de mejora', item: 'mejora', idKey: 'id',
    cols: ['id', 'accion', 'control', 'eje', 'prioridad', 'estado'],
    fields: [F('id', 'ID (MJ-01…)'), F('accion', 'Acción', 'textarea', { wide: 1 }), F('control', 'Control NIST'), SEL('eje', 'Eje de Gobierno TI', OPT.eje),
      SEL('prioridad', 'Prioridad', OPT.prob), SEL('estado', 'Estado', OPT.estadoMejora), F('impacto', 'Cómo fortalece la seguridad (impacto)', 'textarea', { wide: 1 })]
  }
};

/* ---------- Módulos del sistema ---------- */
const MODULES = [
  { id: 'panel', label: 'Panel de resumen', render: renderPanel },
  {
    id: 'proyecto', label: 'Datos del proyecto', blocks: [
      {
        obj: 'proyecto', title: 'Identificación (portada del documento)', fields: [
          F('estudiante', 'Estudiante'), F('nn', 'N° de lista (NN)'), F('carrera', 'Carrera'), F('asignatura', 'Asignatura'),
          F('docente', 'Docente'), F('institucion', 'Institución'), F('sede', 'Sede'), F('titulo', 'Título del documento', 'text', { wide: 1 }), F('caso', 'Caso / solución', 'text', { wide: 1 }),
          F('urlSistema', 'URL del sistema (Cloudflare Pages)'), F('urlRepo', 'URL del repositorio (GitHub)'), F('urlApp', 'URL de la aplicación del caso (AWS)')]
      },
      {
        obj: 'proyecto', title: 'Introducción, conclusiones y referencias', fields: [
          F('introduccion', 'Introducción', 'textarea', { wide: 1, rows: 6 }), F('alcance', 'Alcance', 'textarea', { wide: 1, rows: 4 }),
          F('conclusiones', 'Conclusiones', 'textarea', { wide: 1, rows: 6 }), F('referencias', 'Referencias (una por línea)', 'list', { wide: 1, rows: 6 })]
      }
    ]
  },
  { id: 'planificacion', label: 'Gestión y planificación', blocks: [{ col: 'hitos' }, { col: 'tareas' }, { custom: renderGanttCard }] },
  {
    id: 'problematica', label: 'Problemática y requerimientos', blocks: [
      {
        obj: 'problematica', title: 'Contexto del problema', fields: [
          F('contexto', 'Contexto', 'textarea', { wide: 1, rows: 7 }), F('procesos', 'Procesos afectados (uno por línea)', 'list', { wide: 1 }),
          F('necesidades', 'Necesidades críticas (una por línea)', 'list', { wide: 1 })]
      },
      { col: 'actores' }, { col: 'caracteristicas' }, { col: 'requerimientos' }, { col: 'dependencias' }, { col: 'limitaciones' }
    ]
  },
  {
    id: 'cloud', label: 'Análisis cloud y multicloud', blocks: [
      { col: 'proveedores' }, { custom: renderComparativaCard },
      {
        obj: 'seleccion', title: 'Selección justificada', fields: [
          F('proveedor', 'Proveedor seleccionado'), REF('requerimientos', 'Requerimientos que la justifican', 'requerimientos'),
          F('justificacion', 'Justificación contra RF/RNF', 'textarea', { wide: 1, rows: 7 }),
          F('gobiernoTI', 'Alineación con Gobierno TI y enfoque multicloud', 'textarea', { wide: 1, rows: 5 })]
      }
    ]
  },
  { id: 'nist', label: 'Controles NIST', blocks: [{ col: 'componentes' }, { col: 'controles' }, { custom: renderCapasCard }] },
  {
    id: 'implementacion', label: 'Implementación y bitácora', blocks: [
      {
        custom: renderInfraVivo
      },
      {
        obj: 'infraestructura', title: 'Análisis de la zona de disponibilidad', fields: [
          F('justificacionZona', 'Justificación de la zona', 'textarea', { wide: 1, rows: 5 })]
      },
      { col: 'disponibilidad' }, { col: 'bitacora' }
    ]
  },
  { id: 'evidencias', label: 'Evidencias', blocks: [{ col: 'evidencias' }] },
  {
    id: 'validacion', label: 'Validación y cierre', blocks: [
      { col: 'pruebas' }, { col: 'hallazgos' }, { col: 'cia' }, { col: 'riesgos' }, { col: 'gobiernoTI' }, { col: 'mejoras' }
    ]
  },
  { id: 'clinica', label: 'AWS en vivo (BD e infraestructura)', render: renderClinica },
  { id: 'documento', label: 'Documento y datos', render: renderDocumento }
];

/* ==========================================================================
   Estado y persistencia (IndexedDB, con respaldo en localStorage)
   ========================================================================== */
let S = EMPTY();
let ORIGEN = '';
let current = 'panel';

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(DB_STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function dbGet() {
  try {
    const db = await idb();
    return await new Promise((res, rej) => {
      const q = db.transaction(DB_STORE).objectStore(DB_STORE).get(DB_KEY);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => rej(q.error);
    });
  } catch (e) {
    const raw = localStorage.getItem(DB_KEY);
    return raw ? JSON.parse(raw) : null;
  }
}
async function dbSet(value) {
  try {
    const db = await idb();
    await new Promise((res, rej) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, DB_KEY);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) {
    localStorage.setItem(DB_KEY, JSON.stringify(value));
  }
}

let saveTimer = null;
function save() {
  ORIGEN = 'Navegador (con cambios locales)';
  setSaveState('Guardando…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await dbSet(S);
    setSaveState('Guardado ' + new Date().toLocaleTimeString('es-CL'));
    renderSideFoot();
  }, 300);
}
function setSaveState(t) { document.getElementById('saveState').textContent = t; }

/* Combina los datos cargados con la estructura vacía (tolera campos faltantes) */
function merge(t, d) {
  if (Array.isArray(t)) {
    if (Array.isArray(d)) return d;
    return typeof d === 'string' && d.trim() ? d.split('\n') : [];
  }
  if (t && typeof t === 'object') {
    const src = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const o = {};
    for (const k of Object.keys(t)) o[k] = merge(t[k], src[k]);
    for (const k of Object.keys(src)) if (!(k in o)) o[k] = src[k];
    return o;
  }
  if (d === undefined || d === null) return t;
  if (Array.isArray(d)) return d.join(', ');
  return typeof d === 'object' ? t : String(d);
}
const normalize = d => merge(EMPTY(), d || {});

async function fetchRepo() {
  const r = await fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/* ==========================================================================
   Utilidades
   ========================================================================== */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const refs = v => String(v || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean);
const getPath = p => p.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
function setPath(p, v) {
  const ks = p.split('.'); let o = S;
  ks.slice(0, -1).forEach(k => { o = o[k]; });
  o[ks[ks.length - 1]] = v;
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function countBy(arr, key, opts) {
  const o = {}; opts.forEach(x => { o[x] = 0; });
  arr.forEach(r => { o[r[key]] = (o[r[key]] || 0) + 1; });
  return o;
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function badgeFor(v) {
  const map = {
    Completada: 'ok', Aprobada: 'ok', Implementado: 'ok', Implementada: 'ok', Heredado: 'info', 'Comportamiento esperado': 'ok',
    'En curso': 'info', 'En implementación': 'info', Planificado: '', Propuesta: '', Pendiente: '',
    Bloqueada: 'bad', Fallida: 'bad', Falla: 'bad', 'No implementado': 'bad', Alto: 'bad', Alta: 'bad',
    Desviación: 'warn', Riesgo: 'warn', Medio: 'warn', Media: 'warn', Bajo: 'ok', Baja: 'ok'
  };
  return v in map ? `<span class="badge ${map[v]}">${esc(v)}</span>` : esc(v);
}
const short = (v, n = 110) => { const s = String(v ?? ''); return s.length > n ? s.slice(0, n) + '…' : s; };
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
}
const DAY = 86400000;
const fmtDate = s => { const t = parseDate(s); if (t == null) return s || ''; const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`; };

/* ==========================================================================
   Indicadores calculados (usados por el panel y por el PDF)
   ========================================================================== */
function stats(s = S) {
  const tareas = countBy(s.tareas, 'estado', OPT.estadoTarea);
  const avance = pct(tareas['Completada'], s.tareas.length);
  const porRol = countBy(s.tareas, 'rol', OPT.rol);
  const hitos = s.hitos.map(h => {
    const ts = s.tareas.filter(t => t.hito === h.id);
    const done = ts.filter(t => t.estado === 'Completada').length;
    return { id: h.id, nombre: h.nombre, total: ts.length, completadas: done, avance: pct(done, ts.length) };
  });
  const controles = countBy(s.controles, 'estado', OPT.estadoControl);
  const ctrlImpl = controles['Implementado'] + controles['Heredado'];
  const pruebas = countBy(s.pruebas, 'estado', OPT.estadoPrueba);
  const riesgos = countBy(s.riesgos, 'nivel', OPT.nivel);
  const hallazgos = countBy(s.hallazgos, 'clase', OPT.claseHallazgo);
  const rnf = s.requerimientos.filter(r => r.tipo === 'RNF');
  const rf = s.requerimientos.filter(r => r.tipo === 'RF');
  const trazados = s.requerimientos.filter(r =>
    s.controles.some(c => refs(c.requerimiento).includes(r.id)) ||
    refs(r.controles).some(code => s.controles.some(c => c.codigo === code)));
  const probados = s.requerimientos.filter(r => s.pruebas.some(p => refs(p.requerimiento).includes(r.id)));
  return {
    tareas, avance, porRol, hitos, totalTareas: s.tareas.length,
    controles, ctrlImpl, totalControles: s.controles.length,
    pruebas, totalPruebas: s.pruebas.length, riesgos, totalRiesgos: s.riesgos.length,
    hallazgos, totalHallazgos: s.hallazgos.length,
    rf: rf.length, rnf: rnf.length,
    trazabilidad: pct(trazados.length, s.requerimientos.length),
    cobertura: pct(probados.length, s.requerimientos.length),
    evidencias: s.evidencias.length, bitacora: s.bitacora.length
  };
}

/* Modelo del cronograma (Gantt) por días o semanas */
function gantt(s = S) {
  const ts = s.tareas.filter(t => parseDate(t.inicio) != null && parseDate(t.termino) != null);
  if (!ts.length) return null;
  const min = Math.min(...ts.map(t => parseDate(t.inicio)));
  const max = Math.max(...ts.map(t => parseDate(t.termino)));
  const days = Math.round((max - min) / DAY) + 1;
  const step = days > 31 ? 7 : 1;
  const units = [];
  for (let t = min; t <= max; t += step * DAY) {
    const d = new Date(t);
    units.push({ start: t, end: t + (step - 1) * DAY, label: step === 1 ? String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') : 'Sem ' + (units.length + 1) });
  }
  const rows = ts.map(t => {
    const a = parseDate(t.inicio), b = parseDate(t.termino);
    return { tarea: t, cells: units.map(u => a <= u.end && b >= u.start) };
  });
  return { units, rows, step };
}

/* Verificación de mínimos exigidos por la pauta */
function checklist(s = S) {
  const st = stats(s);
  const rnfCats = new Set(s.requerimientos.filter(r => r.tipo === 'RNF').map(r => r.categoria));
  const ids = new Set(s.pruebas.map(p => p.id));
  const evOk = s.evidencias.length > 0 && s.evidencias.every(e => e.titulo && e.descripcion && e.referencia);
  const tareasOk = s.tareas.length >= 10 && s.tareas.every(t => t.responsable && t.inicio && t.termino && t.estado && t.rol);
  return [
    ['Datos de portada completos (estudiante, NN, URL sistema y repositorio)', !!(s.proyecto.estudiante && s.proyecto.nn && s.proyecto.urlSistema && s.proyecto.urlRepo)],
    ['Mínimo 3 hitos', s.hitos.length >= 3],
    ['Mínimo 10 tareas con responsable, rol, fechas, dependencia y estado', tareasOk],
    ['Contexto, actores, procesos y necesidades críticas', !!(s.problematica.contexto && s.problematica.actores.length && s.problematica.procesos.length && s.problematica.necesidades.length)],
    ['Entre 3 y 5 características clave', s.problematica.caracteristicas.length >= 3 && s.problematica.caracteristicas.length <= 5],
    ['Mínimo 4 requerimientos funcionales (RF-XX)', st.rf >= 4],
    ['Mínimo 4 no funcionales con seguridad, disponibilidad y rendimiento', st.rnf >= 4 && ['Seguridad', 'Disponibilidad', 'Rendimiento'].every(c => rnfCats.has(c))],
    ['Dependencias y limitaciones registradas', s.problematica.dependencias.length > 0 && s.problematica.limitaciones.length > 0],
    ['Mínimo 2 proveedores comparados con costo y fuente', s.proveedores.length >= 2 && s.proveedores.every(p => p.costoMensual && p.fuente)],
    ['Selección de proveedor justificada', !!(s.seleccion.proveedor && s.seleccion.justificacion)],
    ['Mínimo 3 controles NIST con riesgo, punto, capa y requerimiento', s.controles.filter(c => c.codigo && c.riesgo && c.punto && c.capa && c.requerimiento).length >= 3],
    ['Zona de disponibilidad justificada', !!(s.infraestructura.zona && s.infraestructura.justificacionZona)],
    ['Bitácora de implementación con registros', s.bitacora.length > 0],
    ['Evidencias con título, descripción y referencia', evOk],
    ['Pruebas P1 a P4 registradas', ['P1', 'P2', 'P3', 'P4'].every(x => ids.has(x))],
    ['Pruebas ejecutadas (sin pendientes)', s.pruebas.length >= 4 && st.pruebas['Pendiente'] === 0],
    ['Hallazgos vinculados a RF/RNF y control NIST', s.hallazgos.length > 0 && s.hallazgos.every(h => h.requerimiento && h.control)],
    ['Análisis CIA de las 3 dimensiones', OPT.dimension.every(d => s.cia.some(c => c.dimension === d))],
    ['Mínimo 3 riesgos residuales con impacto', s.riesgos.filter(r => r.impacto && r.continuidad).length >= 3],
    ['Gobierno TI: identidad, acceso, monitoreo, continuidad y respaldo', OPT.eje.every(e => s.gobiernoTI.some(g => g.eje === e))],
    ['Mínimo 3 acciones de mejora con control NIST', s.mejoras.filter(m => m.control).length >= 3]
  ];
}

/* ==========================================================================
   Renderizado
   ========================================================================== */
const ICON = {
  panel: '<path d="M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z"/>',
  proyecto: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8z"/>',
  planificacion: '<path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14zM7 11h5v5H7z"/>',
  problematica: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2zm0-4h-2V7h2z"/>',
  cloud: '<path d="M19.35 10.04A7.49 7.49 0 0 0 12 4a7.5 7.5 0 0 0-6.65 4.04A5.99 5.99 0 0 0 6 20h13a5 5 0 0 0 .35-9.96z"/>',
  nist: '<path d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9z"/>',
  implementacion: '<path d="M4 3h16a1 1 0 0 1 1 1v5H3V4a1 1 0 0 1 1-1zm-1 8h18v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zm3-5h2v1H6zm0 8h2v1H6zM8 19h8v2H8z"/>',
  evidencias: '<path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5z"/>',
  validacion: '<path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>',
  clinica: '<path d="M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.5 6 2s-2.13 2-6 2-6-1.5-6-2 2.13-2 6-2zm6 12c0 .5-2.13 2-6 2s-6-1.5-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23zm0-5c0 .5-2.13 2-6 2s-6-1.5-6-2V9.77c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23z"/>',
  documento: '<path d="M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z"/>'
};
function renderNav() {
  $('#nav').innerHTML = MODULES.map(m => `<a data-mod="${m.id}" class="${m.id === current ? 'active' : ''}">
    <svg viewBox="0 0 24 24" aria-hidden="true">${ICON[m.id] || ICON.proyecto}</svg><span>${esc(m.label)}</span></a>`).join('');
}
function renderSideFoot() {
  const p = S.proyecto;
  $('#brandTitle').textContent = p.nn ? `ti3062-${p.nn}` : 'Gestión del proyecto';
  $('#brandSub').textContent = p.estudiante || '';
  $('#origin').textContent = 'Datos: ' + (ORIGEN || '—');
  const crumb = $('#crumb');
  if (crumb) crumb.textContent = [p.asignatura, p.nn ? `N° de lista ${p.nn}` : ''].filter(Boolean).join(' · ') || 'Proyecto integrador';
}
function render() {
  const m = MODULES.find(x => x.id === current) || MODULES[0];
  $('#moduleTitle').textContent = m.label;
  renderNav(); renderSideFoot();
  $('#view').innerHTML = m.render ? m.render() : m.blocks.map(renderBlock).join('');
}
function renderBlock(b) {
  if (b.custom) return b.custom();
  if (b.obj) return renderObjForm(b);
  if (b.col) return renderTable(b.col);
  return '';
}

/* Formulario de objeto (edición directa) */
function inputHtml(f, value, attrs) {
  const rows = f.rows || 3;
  if (f.t === 'textarea') return `<textarea ${attrs} rows="${rows}" ${f.mono ? 'style="font-family:Consolas,monospace;font-size:12.5px"' : ''}>${esc(value)}</textarea>`;
  if (f.t === 'list') return `<textarea ${attrs} rows="${rows}">${esc((value || []).join('\n'))}</textarea>`;
  if (f.t === 'select') return `<select ${attrs}><option value=""></option>${f.opts.map(o => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (f.t === 'date') return `<input type="date" ${attrs} value="${esc(value)}">`;
  if (f.t === 'ref') {
    const src = C[f.src]; const list = 'dl-' + f.src;
    const opts = (getPath(src.path) || []).map(r => r[src.idKey || 'id']).filter(Boolean);
    return `<input ${attrs} list="${list}" value="${esc(value)}"><datalist id="${list}">${opts.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;
  }
  return `<input ${attrs} value="${esc(value)}">`;
}
function renderObjForm(b) {
  const obj = getPath(b.obj);
  return `<div class="card"><h2>${esc(b.title)}</h2><p class="hint">Los cambios se guardan automáticamente en el navegador.</p>
    <div class="form-grid">${b.fields.map(f => `
      <div class="field ${f.wide ? 'wide' : ''}"><label>${esc(f.l)}</label>
        ${inputHtml(f, obj[f.k], `data-path="${b.obj}.${f.k}" data-type="${f.t}"`)}
      </div>`).join('')}</div></div>`;
}

/* Tabla de colección */
function cellHtml(colDef, field, r) {
  const v = r[field.k];
  if (field.t === 'image') return v ? `<img class="thumb" src="${v}" alt="">` : '<span class="badge">sin imagen</span>';
  if (field.t === 'select') return v ? badgeFor(v) : '';
  if (field.t === 'date') return esc(fmtDate(v));
  return esc(short(v));
}
function renderTable(key) {
  const d = C[key]; const rows = getPath(d.path) || [];
  const fmap = Object.fromEntries(d.fields.map(f => [f.k, f]));
  const head = d.cols.map(c => `<th>${esc((fmap[c] || { l: c }).l.replace(/\s*\(.*\)$/, ''))}</th>`).join('');
  const body = rows.map((r, i) => `<tr>${d.cols.map(c => `<td>${cellHtml(d, fmap[c] || { k: c }, r)}</td>`).join('')}
      <td class="acts"><button class="btn small" data-act="edit" data-col="${key}" data-i="${i}">Editar</button>
      <button class="btn small danger" data-act="del" data-col="${key}" data-i="${i}">Eliminar</button></td></tr>`).join('');
  return `<div class="card"><div class="card-head"><div><h2>${esc(d.title)}</h2><p class="hint">${rows.length} registro(s)</p></div>
      <button class="btn primary" data-act="add" data-col="${key}">+ Agregar ${esc(d.item)}</button></div>
      ${rows.length ? `<div class="table-wrap"><table class="data"><thead><tr>${head}<th></th></tr></thead><tbody>${body}</tbody></table></div>` : '<div class="empty">Sin registros.</div>'}
    </div>`;
}

/* ---------- Panel ---------- */
function bar(label, value, total, cls = '') {
  const p = pct(value, total);
  return `<div class="bar-row"><span>${esc(label)}</span><div class="bar"><span class="${cls}" style="width:${p}%"></span></div><b>${value}</b></div>`;
}
function renderPanel() {
  const st = stats();
  const kpi = (label, value, sub, tone = 'red') => `<div class="kpi tone-${tone}"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
  return `
  <div class="kpis">
    ${kpi('Avance del proyecto', st.avance + '%', `${st.tareas['Completada']} de ${st.totalTareas} tareas completadas`)}
    ${kpi('Controles implementados', `${st.ctrlImpl}/${st.totalControles}`, 'Controles NIST operativos', 'green')}
    ${kpi('Pruebas aprobadas', `${st.pruebas['Aprobada']}/${st.totalPruebas}`, `${st.pruebas['Fallida']} fallidas · ${st.pruebas['Pendiente']} pendientes`, 'blue')}
    ${kpi('Riesgos residuales', st.totalRiesgos, `${st.riesgos['Alto']} altos · ${st.riesgos['Medio']} medios · ${st.riesgos['Bajo']} bajos`, 'amber')}
    ${kpi('Trazabilidad', st.trazabilidad + '%', 'Requerimientos con control NIST', 'navy')}
    ${kpi('Cobertura de pruebas', st.cobertura + '%', 'Requerimientos verificados por pruebas', 'navy')}
  </div>
  <div class="grid-2">
    <div class="card"><h2>Tareas por estado</h2>
      ${bar('Completadas', st.tareas['Completada'], st.totalTareas, 'ok')}${bar('En curso', st.tareas['En curso'], st.totalTareas, 'info')}
      ${bar('Pendientes', st.tareas['Pendiente'], st.totalTareas, 'warn')}${bar('Bloqueadas', st.tareas['Bloqueada'], st.totalTareas, 'bad')}</div>
    <div class="card"><h2>Avance por hito</h2>
      ${st.hitos.map(h => bar(`${h.id} ${short(h.nombre, 18)}`, h.completadas, h.total, 'ok')).join('') || '<div class="empty">Sin hitos.</div>'}</div>
    <div class="card"><h2>Controles NIST por estado</h2>
      ${OPT.estadoControl.map(e => bar(e, st.controles[e] || 0, st.totalControles, e === 'Implementado' ? 'ok' : e === 'Heredado' ? 'info' : e === 'No implementado' ? 'bad' : 'warn')).join('')}</div>
    <div class="card"><h2>Pruebas y hallazgos</h2>
      ${bar('Pruebas aprobadas', st.pruebas['Aprobada'], st.totalPruebas, 'ok')}${bar('Pruebas fallidas', st.pruebas['Fallida'], st.totalPruebas, 'bad')}
      ${bar('Pruebas pendientes', st.pruebas['Pendiente'], st.totalPruebas, 'warn')}
      ${OPT.claseHallazgo.map(c => bar('Hallazgo: ' + c, st.hallazgos[c] || 0, st.totalHallazgos, 'info')).join('')}</div>
    <div class="card"><h2>Riesgos residuales por nivel</h2>
      ${bar('Alto', st.riesgos['Alto'], st.totalRiesgos, 'bad')}${bar('Medio', st.riesgos['Medio'], st.totalRiesgos, 'warn')}${bar('Bajo', st.riesgos['Bajo'], st.totalRiesgos, 'ok')}</div>
    <div class="card"><h2>Tareas por rol</h2>
      ${OPT.rol.map(r => bar(r, st.porRol[r] || 0, st.totalTareas, 'info')).join('')}
      <p class="hint" style="margin-top:12px">${st.rf} RF · ${st.rnf} RNF · ${st.bitacora} registros de bitácora · ${st.evidencias} evidencias</p></div>
  </div>`;
}

/* ---------- Gantt ---------- */
function ganttHtml() {
  const g = gantt();
  if (!g) return '<div class="empty">Agrega tareas con fechas para ver el cronograma.</div>';
  const cls = { 'Administración': 'on-adm', 'Desarrollo': 'on-dev', 'Auditoría': 'on-aud' };
  return `<div class="table-wrap"><table class="gantt"><thead><tr><th>Tarea</th>${g.units.map(u => `<th>${u.label}</th>`).join('')}</tr></thead>
    <tbody>${g.rows.map(r => `<tr><td class="name" title="${esc(r.tarea.nombre)}">${esc(r.tarea.id)} ${esc(short(r.tarea.nombre, 48))}</td>
      ${r.cells.map(c => `<td class="${c ? cls[r.tarea.rol] || 'on-adm' : ''}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="legend"><span><i style="background:#c8102e"></i>Administración</span><span><i style="background:#2563eb"></i>Desarrollo</span><span><i style="background:#1f8a4c"></i>Auditoría</span></div>`;
}
function renderGanttCard() { return `<div class="card"><h2>Cronograma (Gantt)</h2><p class="hint">Generado automáticamente desde las fechas de las tareas.</p>${ganttHtml()}</div>`; }

/* ---------- Comparativa cloud ---------- */
const CRITERIOS = [['servicio', 'Servicio equivalente'], ['seguridad', 'Seguridad y cumplimiento'], ['disponibilidad', 'Disponibilidad'],
  ['costoMensual', 'Costo mensual estimado'], ['fuente', 'Fuente del costo'], ['beneficios', 'Beneficios'], ['limitaciones', 'Limitaciones'], ['riesgos', 'Riesgos']];
function renderComparativaCard() {
  const p = S.proveedores;
  if (!p.length) return '';
  return `<div class="card"><h2>Tabla comparativa</h2><p class="hint">Construida automáticamente desde los proveedores registrados.</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Criterio</th>${p.map(x => `<th>${esc(x.nombre)}</th>`).join('')}</tr></thead>
    <tbody>${CRITERIOS.map(([k, l]) => `<tr><td><b>${l}</b></td>${p.map(x => `<td>${esc(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}

/* ---------- Integración por capas ---------- */
function renderCapasCard() {
  return `<div class="card"><h2>Integración de controles por capas</h2><p class="hint">Agrupación automática según la capa de cada control.</p>
    <div class="grid-2">${OPT.capa.map(c => {
      const cs = S.controles.filter(x => x.capa === c);
      return `<div class="capa"><h3>${c} <span class="badge">${cs.length}</span></h3>
        ${cs.map(x => `<div class="capa-item"><b>${esc(x.codigo)}</b> ${esc(x.nombre)} ${badgeFor(x.estado)}<small>${esc(short(x.punto, 140))}</small></div>`).join('') || '<div class="empty">Sin controles.</div>'}</div>`;
    }).join('')}</div></div>`;
}

/* ---------- Documento y datos ---------- */
function renderDocumento() {
  const ck = checklist();
  const ok = ck.filter(c => c[1]).length;
  return `
  <div class="card"><h2>Documento técnico</h2>
    <p class="hint">El PDF se construye en el momento a partir de los datos registrados en el sistema. Si modificas cualquier dato y vuelves a generarlo, el documento refleja el cambio.</p>
    <p class="hint">Formato: Arial 11 pt con interlineado sencillo y evidencias como figuras numeradas dentro del texto. Si el navegador pide permiso para usar las fuentes del equipo, acéptalo para incrustar la Arial instalada; si no, se usa Liberation Sans, que tiene las mismas métricas. Nombre del archivo: <code>${esc(window.PDF_FILENAME ? window.PDF_FILENAME() : 'TI3062_U4_ES07_Informe.pdf')}</code>.</p>
    <button class="btn primary" data-act="pdf">Generar PDF</button></div>
  <div class="card"><h2>Datos del proyecto</h2>
    <p class="hint">Origen actual: <b>${esc(ORIGEN)}</b>. Exporta el JSON y súbelo al repositorio como <code>${DATA_URL}</code> para que el proyecto completo quede respaldado.</p>
    <div class="actions">
      <button class="btn" data-act="export">Exportar JSON</button>
      <button class="btn" data-act="import">Importar JSON</button>
      <button class="btn" data-act="reload">Cargar desde el repositorio</button>
    </div></div>
  <div class="card"><h2>Verificación de mínimos de la pauta (${ok}/${ck.length})</h2>
    <p class="hint">Calculada automáticamente desde los datos.</p>
    <ul class="check">${ck.map(([t, v]) => `<li class="${v ? '' : 'no'}">${esc(t)}</li>`).join('')}</ul></div>`;
}

/* ==========================================================================
   Editor modal de registros
   ========================================================================== */
let editing = null;   // { key, index, record }

function compressImage(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1280; const sc = Math.min(1, max / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = rej; img.src = url;
  });
}

function openEditor(key, index) {
  const d = C[key]; const list = getPath(d.path);
  const rec = index == null ? {} : { ...list[index] };
  if (index == null && key === 'tareas' && S.proyecto.estudiante) rec.responsable = S.proyecto.estudiante;
  if (index == null && key === 'bitacora') { rec.fecha = new Date().toISOString().slice(0, 10); rec.responsable = S.proyecto.estudiante; }
  editing = { key, index, record: rec };
  $('#modalTitle').textContent = (index == null ? 'Agregar ' : 'Editar ') + d.item;
  $('#modalBody').innerHTML = `<div class="form-grid">${d.fields.map(f => {
    if (f.t === 'image') {
      return `<div class="field wide"><label>${esc(f.l)}</label><input type="file" accept="image/*" data-img="${f.k}">
        <span class="tip">También puedes pegar una captura con Ctrl + V. No incluyas llaves privadas, secretos MFA, códigos QR ni códigos de emergencia.</span>
        ${rec[f.k] ? `<img class="preview" id="pv-${f.k}" src="${rec[f.k]}">` : `<img class="preview" id="pv-${f.k}" style="display:none">`}
        ${rec[f.k] ? `<button type="button" class="btn small danger" data-clear="${f.k}">Quitar imagen</button>` : ''}</div>`;
    }
    return `<div class="field ${f.wide ? 'wide' : ''}"><label>${esc(f.l)}</label>${inputHtml(f, rec[f.k], `name="${f.k}" data-type="${f.t}"`)}</div>`;
  }).join('')}</div>`;
  $('#modal').showModal();
}
async function setImage(k, file) {
  const data = await compressImage(file);
  editing.record[k] = data;
  const pv = document.getElementById('pv-' + k); pv.src = data; pv.style.display = '';
}
function saveEditor(e) {
  e.preventDefault();
  const d = C[editing.key]; const rec = editing.record;
  d.fields.forEach(f => {
    if (f.t === 'image') return;
    const el = $('#modalBody').querySelector(`[name="${f.k}"]`);
    if (el) rec[f.k] = f.t === 'list' ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value.trim();
  });
  const list = getPath(d.path);
  if (d.idKey) {
    const id = rec[d.idKey];
    if (!id) { toast('El campo identificador es obligatorio.'); return; }
    if (list.some((r, i) => r[d.idKey] === id && i !== editing.index)) { toast('Ya existe un registro con ese identificador.'); return; }
  }
  if (editing.index == null) list.push(rec); else list[editing.index] = rec;
  $('#modal').close(); save(); render(); toast('Registro guardado');
}

/* ==========================================================================
   Importar / exportar
   ========================================================================== */
function exportJSON() {
  const nn = S.proyecto.nn || 'NN';
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `proyecto-${nn}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`Exportado proyecto-${nn}.json`);
}
function importJSON(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || typeof d !== 'object' || !d.proyecto) throw new Error('El archivo no corresponde a un proyecto.');
      S = normalize(d); save(); ORIGEN = 'Importado desde ' + file.name; render(); toast('Proyecto restaurado completo');
    } catch (err) { toast('No se pudo importar: ' + err.message); }
  };
  r.readAsText(file);
}
/* ==========================================================================
   Aplicación del caso: registros de bd-03 (vía API de web-03)
   ========================================================================== */
let CLINICA_ESTADO = '';
async function pedirJSON(url) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctrl.signal });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.error) throw new Error((d && d.error) || 'HTTP ' + r.status);
    if (!Array.isArray(d.clientes) || !Array.isArray(d.mascotas)) throw new Error('Respuesta sin clientes/mascotas');
    return d;
  } finally { clearTimeout(t); }
}
// Consulta la base de datos de la clínica. En el sitio publicado (HTTPS) usa la función de
// Cloudflare /api/clinica; si se abre por HTTP (local), consulta directo la API de web-03.
let AWS_ESTADO = '';
async function syncAWS() {
  try {
    const r = await fetch('api/aws', { cache: 'no-store' });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw new Error((d && d.error) || 'HTTP ' + r.status);
    if (d.error) throw new Error(d.error);
    S.aws = Object.assign({ instancias: [], securityGroups: [], vpcs: [], subredes: [], tablasRutas: [], volumenes: [], snapshots: [] }, d, { consultado: new Date().toISOString() });
    AWS_ESTADO = 'ok'; return true;
  } catch (e) { AWS_ESTADO = 'Sin datos de AWS: ' + e.message; return false; }
}
function refrescarVista() {
  if (!['clinica', 'panel', 'implementacion'].includes(current)) return;
  if ($('#modal').open) return;
  const f = document.activeElement;
  if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return; // no interrumpir mientras se escribe
  const y = window.scrollY; render(); window.scrollTo(0, y);
}
async function syncClinica(silencioso) {
  const awsOk = syncAWS();
  const urls = ['api/clinica'];
  const app = (S.proyecto.urlApp || '').trim();
  if (/^https?:\/\//.test(app)) urls.push(app.replace(/\/?$/, '/') + 'api.php'); // respaldo: consulta directa a web-03
  let ultimo = null;
  for (const u of urls) {
    try {
      const d = await pedirJSON(u);
      S.clinica = { origen: d.origen || 'bd-03', generado: d.generado || '', consultado: new Date().toISOString(), clientes: d.clientes, mascotas: d.mascotas };
      await dbSet(S);
      CLINICA_ESTADO = 'ok';
      const okA = await awsOk; await dbSet(S);
      refrescarVista();
      if (!silencioso) toast(`Actualizado: ${d.clientes.length} clientes · ${d.mascotas.length} mascotas` + (okA ? ` · ${S.aws.securityGroups.length} Security Groups · ${S.aws.instancias.length} instancias` : ' · AWS sin datos'));
      return true;
    } catch (e) { ultimo = e; }
  }
  await awsOk; await dbSet(S);
  CLINICA_ESTADO = 'Sin conexión con web-03: ' + (ultimo ? ultimo.message : '');
  refrescarVista();
  if (!silencioso) toast('No se pudo consultar bd-03 (¿laboratorio apagado?). Se usan los últimos datos obtenidos.');
  return false;
}
function tablaHtml(hs, rows) {
  return rows.length
    ? `<div class="table-wrap"><table class="data"><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '<div class="empty">Sin registros.</div>';
}
function renderInfraVivo() {
  const a = S.aws || {};
  const zonas = [...new Set((a.instancias || []).map(i => i.zona).filter(Boolean))].join(', ');
  return `<div class="card"><h2>Topología y Security Groups (en vivo desde AWS)</h2>
    <p class="hint">Esta sección no se redacta a mano: se construye con el inventario que web-03 obtiene de la API de AWS cada 15 segundos y se refresca sola en el sistema y en el PDF (secciones 5.1, 5.2 y 5.4).</p>
    <p><b>Región:</b> ${esc(a.region || '—')} · <b>Zona(s) de disponibilidad:</b> ${esc(zonas || '—')}</p></div>
    ${renderAWS(tablaHtml)}`;
}
function renderClinica() {
  const k = S.clinica || { clientes: [], mascotas: [] };
  const cuando = k.consultado ? new Date(k.consultado).toLocaleString('es-CL') : 'nunca';
  const estado = CLINICA_ESTADO === 'ok' ? '<span class="badge ok">Conectado a bd-03</span>'
    : CLINICA_ESTADO ? `<span class="badge bad">${esc(CLINICA_ESTADO)}</span>` : '<span class="badge">Consultando…</span>';
  const tab = (hs, rows) => rows.length
    ? `<div class="table-wrap"><table class="data"><thead><tr>${hs.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '<div class="empty">Sin registros.</div>';
  return `<div class="card"><div class="card-head"><div><h2>Registros de la aplicación del caso</h2>
      <p class="hint">Datos leídos en vivo desde la base de datos <b>ti3062_03</b> de <b>bd-03</b> (MariaDB, subred privada) a través de la API de solo lectura de <b>web-03</b>
      (${esc(S.proyecto.urlApp || '')}api.php). Son los mismos registros que se ingresan en el formulario de la clínica y se incluyen en el informe PDF (sección 5.5).</p></div>
      <button class="btn primary" data-act="sync">Actualizar desde AWS</button></div>
    <p>${estado} <span class="hint">Última consulta: ${esc(cuando)}${k.origen ? ' · ' + esc(k.origen) : ''}</span></p></div>
    <div class="card"><h2>Clientes <span class="badge">${k.clientes.length}</span></h2>
      ${tab(['ID', 'Nombre', 'RUT', 'Teléfono', 'Correo'], k.clientes.map(c => [c.id, c.nombre, c.rut, c.telefono, c.correo]))}</div>
    <div class="card"><h2>Mascotas <span class="badge">${k.mascotas.length}</span></h2>
      ${tab(['ID', 'Mascota', 'Especie', 'Raza', 'Nacimiento', 'Dueño', 'RUT dueño'], k.mascotas.map(m => [m.id, m.nombre, m.especie, m.raza, fmtDate(m.fecha_nacimiento), m.dueno, m.rut]))}</div>
    ${renderAWS(tab)}`;
}
function renderServidor(sv) {
  if (!sv) return '';
  if (sv.error) return `<div class="card"><h2>Configuración de web-03</h2><span class="badge bad">${esc(sv.error)}</span></div>`;
  const pre = t => `<pre class="code" style="white-space:pre-wrap;background:#f3f5f8;padding:10px;border-radius:10px;font-size:12.5px;margin:6px 0 14px">${esc(t || '—')}</pre>`;
  return `<div class="card"><h2>Configuración en vivo de ${esc(sv.hostname)}</h2>
    <p class="hint">${esc(sv.sistema)} · kernel ${esc(sv.kernel)}</p>
    <h3>SSH (sshd -T)</h3>${pre(Object.entries(sv.sshd || {}).map(([k, x]) => k + ' ' + x).join('\n'))}
    <h3>Firewall UFW</h3>${pre(sv.ufw)}
    <h3>Grupos y usuarios</h3>${pre((sv.grupos || []).map(g => `${g.grupo}: ${g.miembros}`).join('\n'))}
    <h3>Sudoers (/etc/sudoers.d)</h3>${pre((sv.sudoers || []).map(x => `# ${x.archivo}\n` + x.reglas.join('\n')).join('\n'))}
    <h3>Reglas de auditd</h3>${pre(sv.auditd)}
    <h3>Volumen cifrado y respaldos</h3>${pre((sv.respaldos || '') + '\n\n' + (sv.luks || '') + '\n\n' + (sv.cron || []).join('\n'))}
    <h3>Puertos en escucha</h3>${pre(sv.puertos)}</div>`;
}
function renderAWS(tab) {
  const a = S.aws || {};
  const sg = a.securityGroups || [];
  const estado = AWS_ESTADO === 'ok' ? '<span class="badge ok">Conectado a la API de AWS</span>'
    : AWS_ESTADO ? `<span class="badge bad">${esc(AWS_ESTADO)}</span>` : '<span class="badge">Consultando…</span>';
  const gen = a.generado ? new Date(a.generado).toLocaleString('es-CL') : '—';
  return `<div class="card"><h2>Infraestructura en AWS (en vivo)</h2>
      <p class="hint">web-03 consulta la API de EC2 y su propia configuración cada 15 segundos con el rol del laboratorio (LabInstanceProfile, sin llaves guardadas) y el sistema lee ese inventario.
      Cualquier cambio en la consola de AWS aparece aquí en unos 20–35 segundos (se refresca solo) y en el PDF. Las IP /32 de administración se muestran parcialmente ocultas.</p>
      <p>${estado} <span class="hint">Inventario generado: ${esc(gen)}</span></p></div>
    <div class="card"><h2>Instancias <span class="badge">${(a.instancias || []).length}</span></h2>
      ${tab(['Nombre', 'ID', 'Estado', 'Tipo', 'Zona', 'IP privada', 'IP pública', 'Security Groups'], (a.instancias || []).map(i => [i.nombre, i.id, i.estado, i.tipo, i.zona, i.ipPrivada, i.ipPublica || '—', i.securityGroups]))}</div>
    <div class="card"><h2>Security Groups <span class="badge">${sg.length}</span></h2>
      ${tab(['Security Group', 'Descripción', 'VPC', 'Protocolo', 'Puerto', 'Origen'], sg.flatMap(g => (g.entrada.length ? g.entrada : [{ protocolo: '—', puerto: 'sin reglas de entrada', origen: '' }]).map(r => [`${g.nombre} (${g.id})`, g.descripcion, g.vpc, r.protocolo, r.puerto, r.origen])))}</div>
    <div class="card"><h2>VPC y subredes</h2>
      ${tab(['Tipo', 'Nombre', 'ID', 'CIDR', 'Zona', 'Detalle'], [...(a.vpcs || []).map(x => ['VPC', x.nombre, x.id, x.cidr, '', x.predeterminada ? 'VPC por defecto' : 'VPC propia']),
        ...(a.subredes || []).map(x => ['Subred', x.nombre, x.id, x.cidr, x.zona, x.ipPublicaAuto ? 'IP pública automática: sí' : 'IP pública automática: no'])])}</div>
    <div class="card"><h2>Tablas de rutas</h2>
      ${tab(['Tabla', 'Subredes asociadas', 'Destino', 'Objetivo', 'Estado'], (a.tablasRutas || []).flatMap(t => t.rutas.map(r => [`${t.nombre || t.id}`, t.subredes, r.destino, r.objetivo, r.estado])))}</div>
    ${renderServidor(a.servidor)}
    <div class="card"><h2>Volúmenes y snapshots</h2>
      ${tab(['Recurso', 'ID', 'Tamaño', 'Detalle', 'Estado'], [...(a.volumenes || []).map(v => ['Volumen', v.id, v.tamanoGB + ' GB', `${v.tipo} · ${v.cifrado ? 'cifrado' : 'sin cifrar'} · ${v.instancia || 'sin adjuntar'}`, v.estado]),
        ...(a.snapshots || []).map(x => ['Snapshot', x.id, x.tamanoGB + ' GB', `${x.descripcion} · ${x.fecha}`, x.estado])])}</div>`;
}

async function reloadRepo() {
  if (!confirm('Se reemplazarán los datos del navegador por los del repositorio. ¿Continuar?')) return;
  try { S = normalize(await fetchRepo()); await dbSet(S); ORIGEN = 'Repositorio (' + DATA_URL + ')'; render(); toast('Datos cargados desde el repositorio'); }
  catch (e) { toast('No se pudo cargar el repositorio: ' + e.message); }
}

/* ==========================================================================
   Eventos
   ========================================================================== */
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-mod]');
  if (nav) { current = nav.dataset.mod; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-act]');
  if (b) {
    const { act, col, i } = b.dataset;
    if (act === 'add') openEditor(col, null);
    if (act === 'edit') openEditor(col, +i);
    if (act === 'del') {
      const d = C[col]; const list = getPath(d.path); const r = list[+i];
      if (confirm(`¿Eliminar ${d.item} ${r[d.idKey] || ''}?`)) { list.splice(+i, 1); save(); render(); }
    }
    if (act === 'export') exportJSON();
    if (act === 'import') $('#fileImport').click();
    if (act === 'reload') reloadRepo();
    if (act === 'sync') syncClinica(false);
    if (act === 'pdf') window.generarPDF();
    return;
  }
  const clr = e.target.closest('[data-clear]');
  if (clr && editing) { delete editing.record[clr.dataset.clear]; const pv = document.getElementById('pv-' + clr.dataset.clear); pv.style.display = 'none'; clr.remove(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.path) {
    const v = el.dataset.type === 'list' ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value;
    setPath(el.dataset.path, v); save(); renderSideFoot();
  }
  if (el.dataset.img && el.files[0]) setImage(el.dataset.img, el.files[0]);
  if (el.id === 'fileImport' && el.files[0]) { importJSON(el.files[0]); el.value = ''; }
});
document.addEventListener('paste', e => {
  if (!editing || !$('#modal').open) return;
  const imgField = C[editing.key].fields.find(f => f.t === 'image');
  const item = [...(e.clipboardData?.items || [])].find(it => it.type.startsWith('image/'));
  if (imgField && item) { e.preventDefault(); setImage(imgField.k, item.getAsFile()); toast('Captura pegada'); }
});
$('#modalForm').addEventListener('submit', saveEditor);
$('#modalCancel').addEventListener('click', () => $('#modal').close());
$('#modal').addEventListener('close', () => { editing = null; });
$('#btnPdf').addEventListener('click', () => window.generarPDF());
$('#btnExport').addEventListener('click', exportJSON);

/* API para el generador de PDF */
window.APP = { state: () => S, stats, gantt, checklist, refs, fmtDate, OPT, CRITERIOS, toast, syncClinica };

/* ==========================================================================
   Inicio: datos del navegador o, si no hay, del repositorio
   ========================================================================== */
(async function init() {
  const local = await dbGet();
  if (local) { S = normalize(local); ORIGEN = 'Navegador (con cambios locales)'; }
  else {
    try { S = normalize(await fetchRepo()); ORIGEN = 'Repositorio (' + DATA_URL + ')'; }
    catch (e) { S = EMPTY(); ORIGEN = 'Proyecto vacío (no se pudo leer el repositorio)'; }
  }
  setSaveState('Listo');
  render();
  syncClinica(true);
  // Tiempo real: se vuelve a consultar AWS y bd-03 cada 20 s mientras la pestaña está visible
  setInterval(() => { if (!document.hidden) syncClinica(true); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncClinica(true); });
})();
