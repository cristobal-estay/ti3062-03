/* ==========================================================================
   Generación del documento técnico en PDF (pdfmake) a partir de los datos.
   Estructura según la pauta: 0 Portada … 7 Evaluación final.
   Formato según la guía: fuente Arial 11, interlineado sencillo e imágenes
   dentro del texto. Se usa la Arial instalada en el equipo cuando el navegador
   lo permite; si no, Liberation Sans (incluida en /fonts), que tiene las
   mismas métricas que Arial.
   ========================================================================== */
'use strict';

(function () {
  const C = {
    rojo: '#e30613', navy: '#3c3c3b', tinta: '#1f2933', gris: '#5f6b7a', claro: '#8a95a3',
    linea: '#d5dbe3', fondo: '#f3f5f8', zebra: '#f8fafc', azul: '#1d4ed8'
  };
  const M = [50, 140, 50, 50];                // márgenes: izq, sup, der, inf (carta 612 × 792; arriba va el encabezado INACAP)
  const CW = 612 - M[0] - M[2];               // ancho útil
  const ROL_COLOR = { 'Administración': C.rojo, 'Desarrollo': '#2563eb', 'Auditoría': '#1f8a4c' };
  const ESTADO_COLOR = {
    'Completada': '#1f8a4c', 'Aprobada': '#1f8a4c', 'Implementado': '#1f8a4c', 'Implementada': '#1f8a4c', 'Mitigado': '#1f8a4c',
    'En curso': '#2563eb', 'Planificado': '#2563eb', 'En implementación': '#2563eb', 'Propuesta': '#2563eb', 'Heredado': '#5f6b7a',
    'Pendiente': '#b26a00', 'Media': '#b26a00', 'Medio': '#b26a00',
    'Bloqueada': '#c0392b', 'Fallida': '#c0392b', 'No implementado': '#c0392b', 'Alta': '#c0392b', 'Alto': '#c0392b',
    'Baja': '#1f8a4c', 'Bajo': '#1f8a4c'
  };

  const v = x => (x === undefined || x === null || String(x).trim() === '' ? '—' : String(x));
  const isImg = x => typeof x === 'string' && x.startsWith('data:image');
  const estado = (x, extra = {}) => ({ text: v(x), bold: true, color: ESTADO_COLOR[x] || C.tinta, ...extra });
  const link = url => (url && /^https?:\/\//.test(url) ? { text: url, link: url, color: C.azul } : { text: v(url) });

  /* ---------- Bloques de texto ---------- */
  const regla = () => ({
    canvas: [
      { type: 'rect', x: 0, y: 0, w: 42, h: 3, color: C.rojo },
      { type: 'line', x1: 42, y1: 1.5, x2: CW, y2: 1.5, lineWidth: 0.6, lineColor: C.linea }
    ],
    margin: [0, 3, 0, 14]
  });
  const h1 = t => ({ stack: [{ text: t, style: 'h1', tocItem: true, tocStyle: { bold: true }, tocMargin: [0, 7, 0, 1] }], margin: [0, 0, 0, 12], pageBreak: 'before' });
  const h2 = t => ({ text: t, style: 'h2', tocItem: true, tocMargin: [16, 2, 0, 0], headlineLevel: 2 });
  const h3 = t => ({ text: t, style: 'h3', headlineLevel: 3 });
  // Texto justificado sin huecos dentro de rutas, comandos o nombres con guion o barra
  // (p. ej. «respaldo-bd», «/etc/app-03/db.ini»): cada palabra que contiene un punto de
  // corte distinto del espacio se envía como una sola pieza.
  const CORTE = /[-\/\u2013\u2014?!|)\]}]/;
  function jt(t) {
    const s = v(t);
    if (!CORTE.test(s)) return [s];
    const out = []; let buf = '';
    (s.match(/\s+|\S+\s*/g) || []).forEach(tok => {
      if (CORTE.test(tok) && tok.trim().length <= 42 && !tok.includes('\n')) {
        if (buf) { out.push(buf); buf = ''; }
        out.push({ text: tok, noWrap: true });
      } else buf += tok;
    });
    if (buf) out.push(buf);
    return out;
  }
  const jtArr = arr => arr.flatMap(x => (typeof x === 'string' ? jt(x) : [x]));
  const p = t => ({ text: jt(t), style: 'p' });
  const campo = (k, val) => ({ text: [{ text: k + ' ', bold: true, color: C.navy }, ...jt(val)], style: 'p' });
  const ul = arr => (arr && arr.length
    ? {
      ul: arr.map(x => (typeof x === 'object' && x !== null
        ? Object.assign({ style: 'li' }, x, Array.isArray(x.text) ? { text: jtArr(x.text) } : {})
        : { text: jt(x), style: 'li' })),
      markerColor: C.rojo, margin: [6, 0, 0, 10]
    }
    : vacio());
  const vacio = t => ({ text: t || 'Sin registros.', italics: true, color: C.claro, margin: [0, 0, 0, 10] });

  /* ---------- Tablas ---------- */
  const celda = c => (typeof c === 'object' && c !== null ? c : { text: v(c) });
  function tabla(headers, rows, widths, fontSize = 9) {
    if (!rows.length) return vacio();
    return {
      table: {
        headerRows: 1, dontBreakRows: true,
        widths: widths || headers.map(() => '*'),
        body: [headers.map(h => ({ text: h, style: 'th' })), ...rows.map(r => r.map(celda))]
      },
      layout: {
        fillColor: i => (i === 0 ? C.navy : (i % 2 === 0 ? C.zebra : null)),
        hLineWidth: (i, node) => (i === 0 || i === 1 || i === node.table.body.length ? 0 : 0.5),
        vLineWidth: () => 0,
        hLineColor: () => C.linea,
        paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 4, paddingBottom: () => 4
      },
      fontSize, color: C.tinta, margin: [0, 2, 0, 14]
    };
  }
  // Tabla de dos columnas (rótulo / valor) para fichas: pruebas, controles…
  function ficha(titulo, chip, filas, colorChip) {
    const body = [[
      { text: chip, bold: true, color: '#ffffff', fillColor: colorChip || C.navy, fontSize: 10, margin: [0, 2, 0, 1] },
      { text: titulo, bold: true, color: C.navy, fillColor: C.fondo, fontSize: 10.5, margin: [0, 2, 0, 1] }
    ]];
    filas.filter(f => f).forEach(([k, val]) => body.push([
      { text: k, bold: true, color: C.gris, fontSize: 8.5, margin: [0, 1, 0, 0] },
      typeof val === 'object' && val !== null ? val : { text: v(val) }
    ]));
    return {
      unbreakable: true, margin: [0, 4, 0, 12],
      table: { widths: [86, '*'], body },
      layout: {
        hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0.8 : 0.4),
        vLineWidth: (i, node) => (i === 0 || i === node.table.widths.length ? 0.8 : 0),
        hLineColor: () => C.linea, vLineColor: () => C.linea,
        paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 3.5, paddingBottom: () => 3.5
      },
      fontSize: 9.5, color: C.tinta
    };
  }
  const codigo = t => ({
    table: { widths: ['*'], body: [[{ text: v(t), fontSize: 8.5, color: '#273444', preserveLeadingSpaces: true }]] },
    layout: { fillColor: () => '#eef2f6', hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 3, paddingBottom: () => 3 },
    margin: [0, 1, 0, 1]
  });

  function kpis(items) {
    return {
      table: {
        widths: items.map(() => '*'), dontBreakRows: true,
        body: [items.map(k => ({
          stack: [
            { text: k[0].toUpperCase(), fontSize: 7, bold: true, color: C.gris, characterSpacing: 0.5 },
            { text: k[1], fontSize: 19, bold: true, color: C.navy, margin: [0, 3, 0, 1] },
            { text: k[2], fontSize: 8, color: C.gris }
          ],
          margin: [8, 7, 6, 7]
        }))]
      },
      layout: { fillColor: () => C.fondo, hLineWidth: () => 4, vLineWidth: () => 4, hLineColor: () => '#ffffff', vLineColor: () => '#ffffff' },
      unbreakable: true, margin: [-4, 0, -4, 10]
    };
  }

  /* ---------- Figuras (evidencias) ---------- */
  function tamFigura(dim, maxW, maxH) {
    if (!dim || !dim.w) return { fit: [maxW, maxH] };
    let w = Math.min(maxW, dim.w * 0.6);          // no ampliar recortes pequeños
    let h = w * dim.h / dim.w;
    if (h > maxH) { h = maxH; w = h * dim.w / dim.h; }
    return { width: w, height: h };
  }
  function figura(e, n, dims) {
    const img = isImg(e.imagen)
      ? { image: e.imagen, ...tamFigura(dims.get(e), CW - 14, 430), alignment: 'center', margin: [0, 5, 0, 5] }
      : { text: 'Sin imagen adjunta.', italics: true, color: C.rojo, alignment: 'center', margin: [0, 18, 0, 18] };
    return {
      unbreakable: true, margin: [0, 4, 0, 16],
      stack: [
        {
          columns: [
            { width: 'auto', table: { body: [[{ text: v(e.id), bold: true, color: '#ffffff', fontSize: 9, margin: [3, 1, 3, 0] }]] }, layout: { fillColor: () => C.rojo, hLineWidth: () => 0, vLineWidth: () => 0 } },
            { width: '*', text: v(e.titulo), bold: true, color: C.navy, fontSize: 11, margin: [7, 1, 0, 0] }
          ]
        },
        { text: [{ text: 'Referencia: ', bold: true }, v(e.referencia)], fontSize: 9, color: C.gris, margin: [0, 3, 0, 5] },
        { table: { widths: ['*'], body: [[img]] }, layout: { hLineColor: () => C.linea, vLineColor: () => C.linea, hLineWidth: () => 0.6, vLineWidth: () => 0.6 } },
        { text: `Figura ${n}. ${v(e.titulo)}`, style: 'caption' },
        { text: [{ text: 'Descripción. ', bold: true, color: C.navy }, ...jt(e.descripcion)], style: 'p' },
        { text: [{ text: 'Qué demuestra. ', bold: true, color: C.navy }, ...jt(e.analisis)], style: 'p', margin: [0, 0, 0, 0] }
      ]
    };
  }

  /* ---------- Cronograma ---------- */
  function cronograma(A, S) {
    const g = A.gantt(S);
    if (!g) return vacio('Sin tareas con fechas.');
    const body = [[{ text: 'Tarea', style: 'th' }, ...g.units.map(u => ({ text: u.label, style: 'th', fontSize: 6.5, alignment: 'center' }))]];
    g.rows.forEach(r => body.push([
      { text: `${r.tarea.id}  ${r.tarea.nombre}`, fontSize: 7.5 },
      ...r.cells.map(c => ({ text: '', fillColor: c ? (ROL_COLOR[r.tarea.rol] || C.rojo) : null }))
    ]));
    return {
      stack: [
        {
          table: { headerRows: 1, widths: [170, ...g.units.map(() => '*')], body },
          layout: {
            fillColor: (i, node, col) => (i === 0 ? C.navy : null),
            hLineColor: () => C.linea, vLineColor: () => C.linea, hLineWidth: () => 0.5, vLineWidth: () => 0.5,
            paddingTop: () => 2.5, paddingBottom: () => 2.5
          }
        },
        {
          text: Object.entries(ROL_COLOR).flatMap(([rol, col]) => [{ text: '■ ', color: col }, rol + '     ']),
          fontSize: 8.5, color: C.gris, margin: [0, 5, 0, 14]
        }
      ]
    };
  }

  /* ---------- Documento ---------- */
  function build(dims, fuente) {
    const A = window.APP; const S = A.state(); const st = A.stats(S); const P = S.proyecto;
    dims = dims || new Map();
    const ahora = new Date().toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' });
    const pr = S.problematica; const inf = S.infraestructura;
    const c = [];

    // Numeración de figuras en el orden en que aparecen en el documento.
    const figN = new Map(); let nFig = 0;
    A.OPT.seccionEv.forEach(sec => S.evidencias.filter(e => e.seccion === sec).forEach(e => figN.set(e, ++nFig)));
    const refEv = ids => A.refs(ids).map(id => {
      const e = S.evidencias.find(x => x.id === id);
      return e && figN.has(e) ? `${id} (Figura ${figN.get(e)})` : id;
    }).join(', ') || '—';
    // El título se mantiene en la misma página que el primer bloque que lo sigue.
    const conTitulo = (titulo, bloques) => (bloques.length
      ? [{ unbreakable: true, stack: [titulo, bloques[0]] }, ...bloques.slice(1)]
      : [titulo, vacio()]);
    const figuras = (sec, titulo) => {
      const evs = S.evidencias.filter(e => e.seccion === sec);
      return evs.length ? conTitulo(h2(titulo), evs.map(e => figura(e, figN.get(e), dims))) : [];
    };

    /* 0. Portada (plantilla INACAP) */
    const lineaRoja = m => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: CW, y2: 0, lineWidth: 1.2, lineColor: C.rojo }], margin: m });
    c.push(
      lineaRoja([0, 10, 0, 0]),
      { text: v(P.titulo).toUpperCase(), fontSize: 20, bold: true, color: C.rojo, alignment: 'center', margin: [20, 56, 20, 14] },
      { text: v(P.caso), fontSize: 15, color: C.rojo, alignment: 'center', margin: [20, 0, 20, 8] },
      { text: v(P.asignatura), fontSize: 11, color: C.gris, alignment: 'center', margin: [20, 0, 20, 56] },
      lineaRoja([0, 0, 0, 0]),
      {
        margin: [0, 44, 0, 0],
        table: {
          widths: [150, '*'],
          body: [
            ['NOMBRE:', v(P.estudiante)], ['N° DE LISTA:', v(P.nn)], ['CARRERA:', v(P.carrera)], ['ASIGNATURA:', v(P.asignatura)],
            ['PROFESOR:', v(P.docente)], ['SEDE:', [P.institucion, P.sede].filter(Boolean).join(', ') || '—'], ['FECHA:', ahora],
            ['SISTEMA:', link(P.urlSistema)], ['REPOSITORIO:', link(P.urlRepo)], ['APLICACIÓN DEL CASO:', link(P.urlApp)]
          ].map(([k, val]) => [
            { text: k, fontSize: 10.5, bold: true, color: C.navy, margin: [0, 2, 0, 2] },
            Object.assign({ fontSize: 10.5, color: C.tinta, margin: [0, 2, 0, 2] }, typeof val === 'object' ? val : { text: val })
          ])
        },
        layout: 'noBorders'
      }
    );

    /* Índice e introducción */
    c.push({ stack: [{ text: 'Índice', style: 'h1' }], margin: [0, 0, 0, 12], pageBreak: 'before' },
      { toc: { textMargin: [0, 2, 0, 2], numberStyle: { color: C.gris } } });
    c.push(h1('Introducción'), p(P.introduccion), h3('Alcance'), p(P.alcance));

    /* 1. Planificación */
    c.push(h1('1. Planificación y gestión'));
    c.push(h2('1.1 Hitos'), tabla(['ID', 'Hito', 'Descripción', 'Inicio', 'Término', 'Avance'],
      S.hitos.map(h => {
        const x = st.hitos.find(y => y.id === h.id) || {};
        return [{ text: v(h.id), bold: true }, h.nombre, h.descripcion, A.fmtDate(h.inicio), A.fmtDate(h.termino), `${x.avance || 0} % (${x.completadas || 0}/${x.total || 0})`];
      }), [28, 96, '*', 54, 54, 62]));
    c.push(h2('1.2 Tareas por rol'));
    A.OPT.rol.forEach(rol => {
      const ts = S.tareas.filter(t => t.rol === rol);
      c.push(h3(`${rol} (${ts.length} ${ts.length === 1 ? 'tarea' : 'tareas'})`), tabla(['ID', 'Hito', 'Tarea', 'Responsable', 'Inicio', 'Término', 'Dep.', 'Estado'],
        ts.map(t => [{ text: v(t.id), bold: true }, t.hito, t.nombre, t.responsable, A.fmtDate(t.inicio), A.fmtDate(t.termino), t.dependencia, estado(t.estado)]),
        [26, 24, '*', 72, 48, 48, 30, 56], 8.5));
    });
    c.push(h2('1.3 Cronograma'), cronograma(A, S));
    c.push(...conTitulo(h2('1.4 Avance'), [kpis([
      ['Avance', `${st.avance} %`, `${st.tareas['Completada']} de ${st.totalTareas} tareas`],
      ['Controles NIST', `${st.ctrlImpl}/${st.totalControles}`, 'implementados o heredados'],
      ['Pruebas', `${st.pruebas['Aprobada']}/${st.totalPruebas}`, `${st.pruebas['Fallida']} fallidas · ${st.pruebas['Pendiente']} pendientes`],
      ['Riesgos residuales', String(st.totalRiesgos), A.OPT.nivel.map(n => `${st.riesgos[n]} ${n.toLowerCase()}`).join(' · ')]
    ]), tabla(['Indicador', 'Valor'], [
      ['Tareas por estado', A.OPT.estadoTarea.map(e => `${e}: ${st.tareas[e]}`).join(' · ')],
      ['Tareas por rol', A.OPT.rol.map(r => `${r}: ${st.porRol[r]}`).join(' · ')],
      ['Hallazgos', A.OPT.claseHallazgo.map(h => `${h}: ${st.hallazgos[h]}`).join(' · ')],
      ['Trazabilidad requerimiento → control NIST', `${st.trazabilidad} %`],
      ['Cobertura de requerimientos por pruebas', `${st.cobertura} %`],
      ['Registros de bitácora y evidencias', `${st.bitacora} configuraciones · ${st.evidencias} evidencias`]
    ].map(([k, val]) => [{ text: k, bold: true }, val]), [190, '*'], 9.5)]));
    c.push(...figuras('Planificación', '1.5 Evidencias de planificación'));

    /* 2. Problemática */
    c.push(h1('2. Problemática y requerimientos'));
    c.push(h2('2.1 Contexto'), p(pr.contexto));
    c.push(h3('Actores'), tabla(['Actor', 'Rol / interés', 'Impacto'], pr.actores.map(a => [{ text: v(a.nombre), bold: true }, a.descripcion, a.impacto]), [96, '*', '*']));
    c.push(h3('Procesos afectados'), ul(pr.procesos), h3('Necesidades críticas'), ul(pr.necesidades));
    c.push(h2('2.2 Características clave'), tabla(['ID', 'Característica', 'Descripción', 'Decisión de diseño'],
      pr.caracteristicas.map(x => [{ text: v(x.id), bold: true }, { text: v(x.titulo), bold: true }, x.descripcion, x.decision]), [26, 92, '*', '*']));
    c.push(h2('2.3 Requerimientos'));
    c.push(h3('Funcionales'), tabla(['ID', 'Descripción', 'Criterio de aceptación', 'Controles'],
      S.requerimientos.filter(r => r.tipo === 'RF').map(r => [{ text: v(r.id), bold: true }, r.descripcion, r.criterio, r.controles]), [42, '*', '*', 64]));
    c.push(h3('No funcionales'), tabla(['ID', 'Categoría', 'Descripción', 'Criterio de aceptación', 'Controles'],
      S.requerimientos.filter(r => r.tipo === 'RNF').map(r => [{ text: v(r.id), bold: true }, r.categoria, r.descripcion, r.criterio, r.controles]), [44, 62, '*', '*', 64]));
    c.push(h2('2.4 Dependencias'), tabla(['Dependencia', 'Descripción', 'Impacto en la arquitectura'], pr.dependencias.map(x => [{ text: v(x.nombre), bold: true }, x.descripcion, x.impacto]), [96, '*', '*']));
    c.push(h2('2.5 Limitaciones'), tabla(['Tipo', 'Limitación', 'Impacto en la arquitectura'], pr.limitaciones.map(x => [{ text: v(x.tipo), bold: true }, x.descripcion, x.impacto]), [70, '*', '*']));

    /* 3. Alternativas cloud */
    c.push(h1('3. Alternativas cloud'));
    c.push(h2('3.1 Alternativas analizadas'));
    if (S.proveedores.length) S.proveedores.forEach(x => c.push(h3(v(x.nombre)), p(x.servicio)));
    else c.push(vacio());
    c.push(h2('3.2 Tabla comparativa'));
    if (S.proveedores.length) {
      c.push(tabla(['Criterio', ...S.proveedores.map(x => x.nombre)],
        A.CRITERIOS.map(([k, l]) => [{ text: l, bold: true }, ...S.proveedores.map(x => x[k])]), [82, ...S.proveedores.map(() => '*')], 8.5));
    } else c.push(vacio());
    c.push(h2('3.3 Justificación de la selección'),
      campo('Proveedor seleccionado:', S.seleccion.proveedor),
      campo('Requerimientos considerados:', S.seleccion.requerimientos),
      p(S.seleccion.justificacion), h3('Gobierno TI y enfoque multicloud'), p(S.seleccion.gobiernoTI));

    /* 4. Controles NIST */
    c.push(h1('4. Controles NIST SP 800-53 Rev. 5'));
    c.push(h2('4.1 Componentes con control de acceso'), tabla(['Componente', 'Tipo', 'Control de acceso', 'Rol protector'],
      S.componentes.map(x => [{ text: v(x.nombre), bold: true }, x.tipo, x.controlAcceso, x.rolProtector]), [92, 58, '*', '*']));
    c.push(h2('4.2 Controles seleccionados'), tabla(['Código', 'Control', 'Riesgo mitigado', 'Punto de aplicación', 'Capa', 'Req.', 'Estado'],
      S.controles.map(x => [{ text: v(x.codigo), bold: true }, x.nombre, x.riesgo, x.punto, x.capa, x.requerimiento, estado(x.estado)]), [44, 62, '*', '*', 50, 40, 58], 8.5));
    c.push(h2('4.3 Justificación de los controles'), tabla(['Control', 'Justificación NIST', 'Impacto en la solución'],
      S.controles.map(x => [{ stack: [{ text: v(x.codigo), bold: true, color: C.rojo }, { text: v(x.nombre), bold: true }] }, x.justificacion, x.impacto]),
      [104, '*', '*'], 9));
    c.push(h2('4.4 Integración por capas'));
    A.OPT.capa.forEach(capa => {
      const cs = S.controles.filter(x => x.capa === capa);
      c.push(h3(`Capa ${capa.toLowerCase()} (${cs.length})`), cs.length
        ? ul(cs.map(x => ({ text: [{ text: `${x.codigo} ${x.nombre}: `, bold: true }, v(x.punto)] })))
        : vacio('Sin controles en esta capa.'));
    });

    /* 5. Implementación */
    c.push(h1('5. Implementación'));
    // 5.1 y 5.2 se construyen en vivo con la API de AWS (sin redacción manual); si no hay inventario se usan los datos guardados
    const W = S.aws || {};
    const vivo = !!W.generado;
    const wCuando = vivo ? new Date(W.generado).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' }) : '';
    const fuenteAWS = vivo
      ? `Información obtenida automáticamente de la API de Amazon EC2 (región ${v(W.region)}) por web-03 con el rol del laboratorio, sin llaves guardadas (inventario del ${wCuando}). Refleja la configuración real de la cuenta al generar el documento; las IP /32 de administración se muestran parcialmente ocultas.`
      : 'No fue posible obtener el inventario en vivo de AWS al generar el documento (instancia web-03 apagada o sin rol asignado); se muestran los datos registrados.';
    if (vivo) {
      const zonas = [...new Set((W.instancias || []).map(i => i.zona).filter(Boolean))].join(', ');
      c.push(...conTitulo(h2('5.1 Topología'), [p(fuenteAWS), campo('Región:', W.region), campo('Zona de disponibilidad:', zonas),
        { unbreakable: true, stack: [h3('Instancias'), tabla(['Nombre', 'ID', 'Estado', 'Tipo', 'Zona', 'IP privada', 'IP pública', 'Security Groups'], (W.instancias || []).map(i => [{ text: v(i.nombre), bold: true }, i.id, i.estado, i.tipo, i.zona, i.ipPrivada, i.ipPublica || '—', i.securityGroups]), [42, '*', 40, 40, 46, 50, 58, 50], 7.5)] }]));
      c.push(h3('VPC y subredes'), tabla(['Tipo', 'Nombre', 'ID', 'CIDR', 'Zona / detalle'],
        [...(W.vpcs || []).map(x => ['VPC', x.nombre, x.id, x.cidr, x.predeterminada ? 'VPC por defecto' : 'VPC propia']),
          ...(W.subredes || []).map(x => ['Subred', x.nombre, x.id, x.cidr, `${x.zona} · IP pública automática: ${x.ipPublicaAuto ? 'sí' : 'no'}`])], [40, '*', '*', 70, '*'], 8));
      c.push(h3('Tablas de rutas'), tabla(['Tabla', 'Subredes', 'Destino', 'Objetivo', 'Estado'],
        (W.tablasRutas || []).flatMap(t => t.rutas.map(r => [t.nombre || t.id, t.subredes, r.destino, r.objetivo, r.estado])), ['*', '*', 70, '*', 44], 8));
      c.push(...conTitulo(h2('5.2 Security Groups'), [p('Reglas de entrada vigentes de cada Security Group, leídas de AWS. La descripción es la registrada en el propio Security Group.'),
        tabla(['Security Group', 'Descripción', 'Protocolo', 'Puerto', 'Origen'],
          (W.securityGroups || []).flatMap(g => (g.entrada.length ? g.entrada : [{ protocolo: '—', puerto: 'sin reglas', origen: '' }]).map(r => [{ text: `${g.nombre}\n${g.id}`, bold: true }, g.descripcion, r.protocolo, r.puerto, r.origen])), ['*', '*', 50, 50, '*'], 8)]));
    } else {
      c.push(h2('5.1 Topología'), p(fuenteAWS), campo('Región:', inf.region), campo('Zona de disponibilidad:', inf.zona),
        tabla(['Componente', 'Valor / configuración', 'Propósito'], inf.topologia.map(x => [{ text: v(x.componente), bold: true }, x.valor, x.proposito]), [96, '*', '*']));
      c.push(h2('5.2 Security Groups'), tabla(['Security Group', 'Puerto', 'Protocolo', 'Origen', 'Propósito'],
        inf.reglasSG.map(x => [{ text: v(x.sg), bold: true }, x.puerto, x.protocolo, x.origen, x.proposito]), [74, 46, 50, 96, '*']));
    }
    const t53 = h2('5.3 Endurecimiento y bitácora de implementación');
    const SV = W.servidor;
    if (!(SV && !SV.error)) c.push(t53);
    else {
      c.push(...conTitulo({ stack: [t53, h3(`Configuración en vivo de ${v(SV.hostname)} (${v(SV.sistema)})`)] }, [
        p('Salida obtenida directamente del servidor al generar el documento (no redactada a mano).'),
        { unbreakable: true, stack: [{ text: 'SSH (sshd -T)', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo(Object.entries(SV.sshd || {}).map(([k, x]) => k + ' ' + x).join('\n'))] }]));
      c.push({ unbreakable: true, stack: [{ text: 'Firewall UFW', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo(SV.ufw)] });
      c.push({ unbreakable: true, stack: [{ text: 'Grupos funcionales', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo((SV.grupos || []).map(g => `${g.grupo}: ${g.miembros}`).join('\n'))] });
      c.push({ unbreakable: true, stack: [{ text: 'Sudoers (/etc/sudoers.d)', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo((SV.sudoers || []).map(x => `# ${x.archivo}\n` + x.reglas.join('\n')).join('\n'))] });
      c.push({ unbreakable: true, stack: [{ text: 'Reglas de auditd', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo(SV.auditd)] });
      c.push({ unbreakable: true, stack: [{ text: 'Volumen cifrado, respaldos y tareas programadas', bold: true, color: C.navy, margin: [0, 6, 0, 2] }, codigo([SV.respaldos, SV.luks, (SV.cron || []).join('\n')].filter(Boolean).join('\n\n'))] });
      c.push(h3('Bitácora de implementación'));
    }
    const bit = [...S.bitacora].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    if (bit.length) {
      c.push({
        table: {
          headerRows: 1, dontBreakRows: true, widths: [70, '*'],
          body: [[{ text: 'Fecha', style: 'th' }, { text: 'Configuración, comando o archivo aplicado y justificación', style: 'th' }],
            ...bit.map(x => [
              { stack: [{ text: A.fmtDate(x.fecha), bold: true, fontSize: 9.5 }, { text: v(x.categoria), fontSize: 8, color: C.rojo, bold: true, margin: [0, 2, 0, 0] }, { text: v(x.rol), fontSize: 8, color: C.gris }] },
              {
                stack: [
                  { text: v(x.configuracion), bold: true, color: C.navy, fontSize: 9.5 },
                  codigo(x.comando),
                  x.justificacion ? { text: [{ text: 'Justificación: ', bold: true }, x.justificacion], fontSize: 9, margin: [0, 1, 0, 1] } : null,
                  { text: `Responsable: ${v(x.responsable)} · Tarea: ${v(x.tarea)} · Control: ${v(x.control)} · Evidencia: ${refEv(x.evidencia)}`, fontSize: 8, color: C.gris }
                ].filter(Boolean)
              }
            ])]
        },
        layout: {
          fillColor: i => (i === 0 ? C.navy : (i % 2 === 0 ? C.zebra : null)),
          hLineWidth: (i, node) => (i <= 1 || i === node.table.body.length ? 0 : 0.5), vLineWidth: () => 0, hLineColor: () => C.linea,
          paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 5, paddingBottom: () => 5
        },
        color: C.tinta, margin: [0, 2, 0, 14]
      });
    } else c.push(vacio());
    c.push(h2('5.4 Disponibilidad'), h3('Justificación de la zona de disponibilidad'), p(inf.justificacionZona),
      tabla(['Acción', 'Detalle', 'Estado'], inf.disponibilidad.map(x => [{ text: v(x.accion), bold: true }, x.detalle, estado(x.estado)]), [110, '*', 64]));
    if (vivo) c.push(h3('Volúmenes y snapshots (en vivo desde AWS)'), tabla(['Recurso', 'ID', 'Tamaño', 'Detalle', 'Estado'],
      [...(W.volumenes || []).map(x => ['Volumen', x.id, x.tamanoGB + ' GB', `${x.tipo} · ${x.cifrado ? 'cifrado' : 'sin cifrar'} · ${x.instancia || 'sin adjuntar'}`, x.estado]),
        ...(W.snapshots || []).map(x => ['Snapshot', x.id, x.tamanoGB + ' GB', `${x.descripcion} · ${x.fecha}`, x.estado])], [48, '*', 40, '*', 50], 8));
    // 5.5 Registros reales de la aplicación del caso, leídos desde bd-03
    const K = S.clinica || { clientes: [], mascotas: [] };
    const kCuando = K.consultado ? new Date(K.consultado).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' }) : '';
    c.push(...conTitulo(h2('5.5 Datos registrados en la aplicación del caso'), [
      p(K.consultado
        ? `Registros almacenados en la base de datos ${'ti3062_03'} de bd-03 (MariaDB, subred privada 10.3.2.0/24), obtenidos por el sistema a través de la API de solo lectura de web-03 (${v(P.urlApp)}api.php; consulta del ${kCuando}). Corresponden a los datos ingresados en el formulario de la aplicación y demuestran la relación entre las tablas clientes y mascotas (clave foránea cliente_id).`
        : 'Aún no se han consultado los registros de la aplicación del caso: la instancia web-03 no respondió al generar el documento.'),
      { unbreakable: true, stack: [h3(`Clientes (${K.clientes.length})`), tabla(['ID', 'Nombre', 'RUT', 'Teléfono', 'Correo'], K.clientes.map(x => [{ text: v(x.id), bold: true }, x.nombre, x.rut, x.telefono, x.correo]), [30, '*', 70, 82, '*'])] }
    ]));
    c.push(h3(`Mascotas (${K.mascotas.length})`), tabla(['ID', 'Mascota', 'Especie', 'Raza', 'Nacimiento', 'Dueño (cliente_id)'],
      K.mascotas.map(x => [{ text: v(x.id), bold: true }, x.nombre, x.especie, x.raza, A.fmtDate(x.fecha_nacimiento), `${v(x.dueno)} (${v(x.cliente_id)})`]), [30, '*', 52, '*', 62, '*']));
    c.push(...figuras('Implementación', '5.6 Evidencias de implementación'));

    /* 6. Validación */
    c.push(h1('6. Validación'));
    c.push(h2('6.1 Resumen de pruebas'), tabla(['ID', 'Prueba', 'Estado', 'Control NIST', 'Req.', 'Evidencia'],
      S.pruebas.map(x => [{ text: v(x.id), bold: true }, x.nombre, estado(x.estado), x.control, x.requerimiento, refEv(x.evidencia)]), [24, '*', 54, 72, 72, 86], 8.5));
    c.push(...conTitulo(h2('6.2 Detalle de las pruebas'), S.pruebas.map(x => ficha(v(x.nombre), v(x.id), [
      ['Objetivo', x.objetivo], ['Comando', codigo(x.comando)], ['Esperado', x.esperado], ['Obtenido', x.obtenido],
      ['Estado', estado(x.estado)], ['Control NIST', x.control], ['Requerimiento', x.requerimiento],
      ['Evidencia', refEv(x.evidencia)], ['Interpretación', x.interpretacion]
    ], ESTADO_COLOR[x.estado] || C.navy))));
    c.push(h2('6.3 Verificación de controles'), tabla(['Control', 'Nombre', 'Estado', 'Pruebas', 'Resultado'],
      S.controles.map(ctrl => {
        const ps = S.pruebas.filter(x => A.refs(x.control).includes(ctrl.codigo));
        const res = ps.length ? ps.map(x => `${x.id}: ${x.estado}`).join(', ') : 'Sin prueba asociada';
        return [{ text: v(ctrl.codigo), bold: true }, ctrl.nombre, estado(ctrl.estado), ps.map(x => x.id).join(', '), res];
      }), [52, '*', 68, 62, 120], 8.5));
    c.push(h2('6.4 Hallazgos y contraste con NIST'), tabla(['ID', 'Hallazgo', 'Req. / control', 'Riesgo e impacto', 'Corrección o mejora'],
      S.hallazgos.map(x => [
        { stack: [{ text: v(x.id), bold: true }, { text: v(x.clase), fontSize: 7.5, color: C.rojo, bold: true }] },
        x.descripcion, `${v(x.requerimiento)}\n${v(x.control)}`, `${v(x.riesgo)}\nImpacto: ${v(x.impacto)}`, x.correccion
      ]), [50, '*', 56, '*', '*'], 8.5));
    c.push(...figuras('Validación', '6.5 Evidencias de validación'));

    /* 7. Evaluación final */
    c.push(h1('7. Evaluación final'));
    c.push(h2('7.1 Análisis CIA'), tabla(['Dimensión', 'Controles', 'Pruebas', 'Análisis', 'Impacto operativo'],
      S.cia.map(x => [{ text: v(x.dimension), bold: true }, x.controles, x.pruebas, x.analisis, x.impacto]), [66, 66, 44, '*', '*'], 8.5));
    c.push(h2('7.2 Riesgos residuales'), tabla(['ID', 'Riesgo', 'Prob.', 'Impacto', 'Nivel', 'Impacto en continuidad', 'Tratamiento'],
      S.riesgos.map(x => [{ text: v(x.id), bold: true }, x.descripcion, x.probabilidad, x.impacto, estado(x.nivel), x.continuidad, x.tratamiento]), [32, '*', 36, 40, 36, '*', '*'], 8.5));
    c.push(h2('7.3 Coherencia con Gobierno TI'), tabla(['Eje', 'Implementado', 'Evidencia', 'Referencia', 'Brecha'],
      S.gobiernoTI.map(x => [{ text: v(x.eje), bold: true }, x.implementado, x.evidencia, x.referencia, x.brecha]), [58, '*', 62, 70, '*'], 8.5));
    c.push(h2('7.4 Acciones de mejora'), tabla(['ID', 'Acción', 'Control', 'Eje', 'Prioridad', 'Estado', 'Impacto'],
      S.mejoras.map(x => [{ text: v(x.id), bold: true }, x.accion, x.control, x.eje, estado(x.prioridad), estado(x.estado), x.impacto]), [34, '*', 54, 52, 46, 50, '*'], 8.5));
    c.push(...figuras('Evaluación', '7.5 Evidencias de la evaluación'));

    /* Conclusiones y referencias */
    c.push(h1('Conclusiones'), p(P.conclusiones));
    c.push(h1('Referencias'), P.referencias && P.referencias.length
      ? { ol: P.referencias.map(x => ({ text: v(x), style: 'li', alignment: 'left', margin: [0, 0, 0, 4] })), margin: [6, 0, 0, 0] }
      : vacio());
    if (IMG.contraportada) c.push({ image: IMG.contraportada, width: 300, alignment: 'center', margin: [0, 40, 0, 0], pageBreak: 'before' });

    return {
      pageSize: 'LETTER',
      pageMargins: M,
      info: {
        title: `${v(P.titulo)} — ${v(P.estudiante)}`, author: v(P.estudiante), subject: `${v(P.asignatura)} · ${v(P.caso)}`,
        keywords: 'AWS, NIST SP 800-53, seguridad cloud', creator: `Sistema de gestión ti3062-${v(P.nn)}${fuente ? ' · ' + fuente : ''}`
      },
      background: (page, size) => [
        IMG.encabezado ? { image: IMG.encabezado, width: size.width, absolutePosition: { x: 0, y: 0 } } : null,
        IMG.pie ? { image: IMG.pie, width: size.width, height: 7, absolutePosition: { x: 0, y: size.height - 7 } } : null
      ].filter(Boolean),
      header: (page, pages) => (page === 1 || (IMG.contraportada && page === pages) ? null : {
        margin: [M[0], 120, M[2], 0],
        table: {
          widths: ['*', 'auto'],
          body: [[{ text: v(P.asignatura), fontSize: 8, color: C.gris }, { text: `ti3062-${v(P.nn)} · ${v(P.estudiante)}`, fontSize: 8, color: C.gris, alignment: 'right' }]]
        },
        layout: { hLineWidth: i => (i === 1 ? 0.6 : 0), vLineWidth: () => 0, hLineColor: () => C.linea, paddingLeft: () => 0, paddingRight: () => 0, paddingBottom: () => 5 }
      }),
      footer: (page, pages) => (page === 1 || (IMG.contraportada && page === pages) ? null : {
        margin: [M[0], 20, M[2], 0],
        columns: [
          { text: `Generado el ${ahora}`, fontSize: 8, color: C.claro },
          { text: [{ text: 'Página ', color: C.claro }, { text: String(page), bold: true, color: C.gris }, { text: ` de ${pages}`, color: C.claro }], fontSize: 8, alignment: 'right' }
        ]
      }),
      pageBreakBefore: (node, siguientes) => !!node.headlineLevel && siguientes.length === 0,
      content: c,
      styles: {
        h1: { fontSize: 17, bold: true, color: C.rojo, alignment: 'center' },
        h2: { fontSize: 13, bold: true, color: C.rojo, margin: [0, 12, 0, 6] },
        h3: { fontSize: 11, bold: true, color: C.navy, margin: [0, 6, 0, 4] },
        p: { fontSize: 11, alignment: 'justify', margin: [0, 0, 0, 7] },
        li: { fontSize: 11, alignment: 'justify', margin: [0, 0, 0, 2] },
        th: { bold: true, fontSize: 8.5, color: '#ffffff' },
        caption: { fontSize: 9, italics: true, color: C.gris, alignment: 'center', margin: [0, 4, 0, 6] }
      },
      defaultStyle: { font: 'Arial', fontSize: 11, lineHeight: 1, color: C.tinta }
    };
  }

  /* ---------- Fuentes: Arial del equipo o Liberation Sans ---------- */
  const ROBOTO = { normal: 'Roboto-Regular.ttf', bold: 'Roboto-Medium.ttf', italics: 'Roboto-Italic.ttf', bolditalics: 'Roboto-MediumItalic.ttf' };
  const ARCH = { normal: 'Arial-Regular.ttf', bold: 'Arial-Bold.ttf', italics: 'Arial-Italic.ttf', bolditalics: 'Arial-BoldItalic.ttf' };
  const LOCAL = { normal: 'ArialMT', bold: 'Arial-BoldMT', italics: 'Arial-ItalicMT', bolditalics: 'Arial-BoldItalicMT' };
  const RESPALDO = {
    normal: 'fonts/LiberationSans-Regular.ttf', bold: 'fonts/LiberationSans-Bold.ttf',
    italics: 'fonts/LiberationSans-Italic.ttf', bolditalics: 'fonts/LiberationSans-BoldItalic.ttf'
  };
  let fuentes = null;
  const conPlazo = (promesa, ms) => Promise.race([promesa, new Promise((_, rej) => setTimeout(() => rej(new Error('plazo')), ms))]);

  // Se llama dentro del clic, antes de cualquier await: el navegador exige un gesto del usuario para pedir permiso.
  function pedirArialLocal() {
    if (fuentes || typeof window.queryLocalFonts !== 'function') return null;
    try { return window.queryLocalFonts({ postscriptNames: Object.values(LOCAL) }); } catch (e) { return null; }
  }

  async function cargarFuentes(promesaLocal) {
    if (fuentes) return fuentes;
    if (promesaLocal) {
      try {
        const lista = await conPlazo(promesaLocal, 20000);
        const porNombre = {}; lista.forEach(f => { porNombre[f.postscriptName] = f; });
        if (Object.values(LOCAL).every(n => porNombre[n])) {
          const vfs = {};
          for (const [k, ps] of Object.entries(LOCAL)) vfs[ARCH[k]] = new Uint8Array(await (await porNombre[ps].blob()).arrayBuffer());
          return (fuentes = { vfs, nombre: 'Arial' });
        }
      } catch (e) { /* sin permiso o sin Arial: se usa el respaldo */ }
    }
    try {
      const vfs = {};
      await Promise.all(Object.entries(RESPALDO).map(async ([k, url]) => {
        const r = await fetch(url); if (!r.ok) throw new Error(url);
        vfs[ARCH[k]] = new Uint8Array(await r.arrayBuffer());
      }));
      return (fuentes = { vfs, nombre: 'Liberation Sans (métricas de Arial)' });
    } catch (e) {
      return null;
    }
  }

  function medirImagenes(S) {
    const dims = new Map();
    return Promise.all(S.evidencias.filter(e => isImg(e.imagen)).map(e => new Promise(res => {
      const im = new Image();
      im.onload = () => { dims.set(e, { w: im.naturalWidth, h: im.naturalHeight }); res(); };
      im.onerror = () => res();
      im.src = e.imagen;
    }))).then(() => dims);
  }

  function fileName() {
    const P = window.APP.state().proyecto;
    const ap = String(P.estudiante || 'Estudiante').trim().split(/\s+/).slice(-2).join('_')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
    return `TI3062_U4_ES07_Informe_${ap}.pdf`;
  }

  /* ---------- Imágenes de la plantilla INACAP ---------- */
  const IMG = {};
  async function cargarPlantilla() {
    if (IMG.listo) return;
    const leer = async url => {
      const r = await fetch(url); if (!r.ok) throw new Error(url);
      const b = await r.blob();
      return new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); });
    };
    await Promise.all(Object.entries({ encabezado: 'img/inacap-encabezado.jpg', pie: 'img/inacap-pie.jpg', contraportada: 'img/inacap-contraportada.jpg' })
      .map(async ([k, u]) => { try { IMG[k] = await leer(u); } catch (e) { /* sin imagen: el documento se genera igual */ } }));
    IMG.listo = true;
  }

  async function documento(promesaLocal) {
    const [f, dims] = await Promise.all([cargarFuentes(promesaLocal), medirImagenes(window.APP.state()), cargarPlantilla()]);
    const fonts = { Roboto: Object.assign({}, (window.pdfMake.fonts && window.pdfMake.fonts.Roboto) || ROBOTO) };
    const vfs = Object.assign({}, window.pdfMake.vfs);
    fonts.Arial = f ? Object.assign({}, ARCH) : Object.assign({}, fonts.Roboto);
    if (f) Object.assign(vfs, f.vfs);
    return { def: build(dims, f ? f.nombre : 'Roboto'), fonts, vfs, fuente: f ? f.nombre : 'Roboto' };
  }

  let ocupado = false;
  window.generarPDF = async function () {
    if (!window.pdfMake) { alert('No se pudo cargar la librería de PDF. Revisa tu conexión a Internet y recarga la página.'); return; }
    if (ocupado) return;
    ocupado = true;
    const promesaLocal = pedirArialLocal();
    const aviso = window.APP && window.APP.toast;
    if (aviso) aviso('Consultando bd-03 y generando el PDF…');
    try {
      if (window.APP && window.APP.syncClinica) await window.APP.syncClinica(true);
      const d = await documento(promesaLocal);
      window.pdfMake.createPdf(d.def, null, d.fonts, d.vfs).download(fileName());
      if (aviso) aviso(`PDF generado · ${d.fuente} · 11 pt`);
    } catch (e) {
      console.error(e); alert('Error al generar el PDF: ' + (e && e.message ? e.message : e));
    } finally {
      ocupado = false;
    }
  };
  window.PDF_BUILD = build;
  window.PDF_DOC = documento;
  window.PDF_FILENAME = fileName;
})();
