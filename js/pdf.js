/* ==========================================================================
   Generación del documento técnico en PDF (pdfmake) a partir de los datos.
   Estructura según la pauta: 0 Portada … 7 Evaluación final.
   ========================================================================== */
'use strict';

(function () {
  const ROJO = '#c8102e';
  const v = x => (x === undefined || x === null || String(x).trim() === '' ? '—' : String(x));
  const isImg = x => typeof x === 'string' && x.startsWith('data:image');

  /* ---------- Bloques reutilizables ---------- */
  const h1 = t => ({ text: t, style: 'h1', tocItem: true, pageBreak: 'before' });
  const h2 = t => ({ text: t, style: 'h2', tocItem: true, tocMargin: [14, 0, 0, 0] });
  const h3 = t => ({ text: t, style: 'h3' });
  const p = t => ({ text: v(t), style: 'p' });
  const ul = arr => (arr && arr.length ? { ul: arr.map(x => ({ text: v(x), style: 'p' })), margin: [0, 0, 0, 8] } : p(''));
  const empty = t => ({ text: t || 'Sin registros.', italics: true, color: '#6b7785', margin: [0, 0, 0, 8] });

  function table(headers, rows, widths, fontSize = 8.5) {
    if (!rows.length) return empty();
    return {
      table: {
        headerRows: 1,
        widths: widths || headers.map(() => '*'),
        body: [headers.map(h => ({ text: h, style: 'th' })), ...rows.map(r => r.map(c => (typeof c === 'object' && c !== null ? c : { text: v(c) })))]
      },
      layout: {
        fillColor: (i) => (i === 0 ? '#f0f3f7' : null),
        hLineColor: () => '#dde3ea', vLineColor: () => '#dde3ea',
        paddingTop: () => 3, paddingBottom: () => 3
      },
      fontSize, margin: [0, 2, 0, 10]
    };
  }

  function evidencias(S, seccion) {
    const evs = S.evidencias.filter(e => e.seccion === seccion);
    if (!evs.length) return [empty('Sin evidencias registradas para esta sección.')];
    return evs.map(e => ({
      stack: [
        { text: `${v(e.id)} — ${v(e.titulo)}`, bold: true, fontSize: 10, margin: [0, 4, 0, 2] },
        isImg(e.imagen) ? { image: e.imagen, fit: [500, 300], alignment: 'center', margin: [0, 2, 0, 4] } : { text: '[Sin imagen adjunta]', italics: true, color: '#c0392b' },
        { text: [{ text: 'Descripción: ', bold: true }, v(e.descripcion)], style: 'small' },
        { text: [{ text: 'Referencia: ', bold: true }, v(e.referencia)], style: 'small' },
        { text: [{ text: 'Qué demuestra: ', bold: true }, v(e.analisis)], style: 'small', margin: [0, 0, 0, 10] }
      ],
      unbreakable: true
    }));
  }

  function ganttTable(A, S) {
    const g = A.gantt(S);
    if (!g) return empty('Sin tareas con fechas.');
    const color = { 'Administración': ROJO, 'Desarrollo': '#2563eb', 'Auditoría': '#1f8a4c' };
    const body = [[{ text: 'Tarea', style: 'th' }, ...g.units.map(u => ({ text: u.label, style: 'th', fontSize: 6, alignment: 'center' }))]];
    g.rows.forEach(r => body.push([
      { text: `${r.tarea.id} ${r.tarea.nombre}`, fontSize: 7 },
      ...r.cells.map(c => ({ text: '', fillColor: c ? (color[r.tarea.rol] || ROJO) : null }))
    ]));
    return {
      stack: [
        { table: { headerRows: 1, widths: [150, ...g.units.map(() => '*')], body }, layout: { hLineColor: () => '#dde3ea', vLineColor: () => '#dde3ea' } },
        { text: [{ text: '■ ', color: ROJO }, 'Administración   ', { text: '■ ', color: '#2563eb' }, 'Desarrollo   ', { text: '■ ', color: '#1f8a4c' }, 'Auditoría'], fontSize: 8, margin: [0, 4, 0, 10] }
      ]
    };
  }

  /* ---------- Documento ---------- */
  function build() {
    const A = window.APP; const S = A.state(); const st = A.stats(S); const P = S.proyecto;
    const ahora = new Date().toLocaleString('es-CL');
    const pr = S.problematica; const inf = S.infraestructura;
    const c = [];

    /* 0. Portada */
    c.push(
      { text: v(P.asignatura), alignment: 'center', color: '#6b7785', margin: [0, 60, 0, 6] },
      { text: v(P.carrera), alignment: 'center', color: '#6b7785', margin: [0, 0, 0, 40] },
      { text: v(P.titulo), style: 'title' },
      { text: v(P.caso), alignment: 'center', fontSize: 13, color: ROJO, margin: [0, 6, 0, 50] },
      {
        table: {
          widths: [150, '*'],
          body: [
            ['Estudiante', v(P.estudiante)], ['Número de lista', v(P.nn)], ['Docente', v(P.docente)], ['Sede', v(P.sede)],
            ['Fecha de generación', ahora], ['URL del sistema', v(P.urlSistema)], ['URL del repositorio', v(P.urlRepo)],
            ['URL de la aplicación del caso', v(P.urlApp)]
          ].map(r => [{ text: r[0], bold: true }, r[1]])
        },
        layout: 'lightHorizontalLines', fontSize: 10, margin: [40, 0, 40, 0]
      },
      { text: 'Documento generado automáticamente por el sistema de gestión a partir de los datos registrados.', alignment: 'center', italics: true, fontSize: 8, color: '#6b7785', margin: [0, 60, 0, 0] }
    );

    /* Índice e introducción */
    c.push({ toc: { title: { text: 'Índice', style: 'h1' } }, pageBreak: 'before' });
    c.push(h1('Introducción'), p(P.introduccion), h3('Alcance'), p(P.alcance));

    /* 1. Planificación */
    c.push(h1('1. Planificación y gestión'));
    c.push(h2('1.1 Hitos'), table(['ID', 'Hito', 'Descripción', 'Inicio', 'Término', 'Avance'],
      S.hitos.map(h => { const x = st.hitos.find(y => y.id === h.id) || {}; return [h.id, h.nombre, h.descripcion, A.fmtDate(h.inicio), A.fmtDate(h.termino), `${x.avance || 0}% (${x.completadas || 0}/${x.total || 0})`]; }),
      [28, 90, '*', 52, 52, 55]));
    c.push(h2('1.2 Tareas por rol'));
    A.OPT.rol.forEach(rol => {
      const ts = S.tareas.filter(t => t.rol === rol);
      c.push(h3(`${rol} (${ts.length})`), table(['ID', 'Hito', 'Tarea', 'Responsable', 'Inicio', 'Término', 'Dependencia', 'Estado'],
        ts.map(t => [t.id, t.hito, t.nombre, t.responsable, A.fmtDate(t.inicio), A.fmtDate(t.termino), t.dependencia, t.estado]),
        [24, 22, '*', 70, 46, 46, 44, 46], 7.5));
    });
    c.push(h2('1.3 Cronograma'), ganttTable(A, S));
    c.push(h2('1.4 Avance'), table(['Indicador', 'Valor'], [
      ['Avance del proyecto', `${st.avance}% (${st.tareas['Completada']} de ${st.totalTareas} tareas completadas)`],
      ['Tareas por estado', A.OPT.estadoTarea.map(e => `${e}: ${st.tareas[e]}`).join(' · ')],
      ['Controles implementados', `${st.ctrlImpl} de ${st.totalControles}`],
      ['Pruebas', A.OPT.estadoPrueba.map(e => `${e}: ${st.pruebas[e]}`).join(' · ')],
      ['Riesgos residuales', A.OPT.nivel.map(e => `${e}: ${st.riesgos[e]}`).join(' · ')],
      ['Trazabilidad requerimiento → control', `${st.trazabilidad}%`],
      ['Cobertura de requerimientos por pruebas', `${st.cobertura}%`]
    ], [170, '*'], 9));
    c.push(...evidencias(S, 'Planificación'));

    /* 2. Problemática */
    c.push(h1('2. Problemática y requerimientos'));
    c.push(h2('2.1 Contexto'), p(pr.contexto));
    c.push(h3('Actores'), table(['Actor', 'Rol / interés', 'Impacto'], pr.actores.map(a => [a.nombre, a.descripcion, a.impacto]), [90, '*', '*']));
    c.push(h3('Procesos afectados'), ul(pr.procesos), h3('Necesidades críticas'), ul(pr.necesidades));
    c.push(h2('2.2 Características clave'), table(['ID', 'Característica', 'Descripción', 'Decisión de diseño'],
      pr.caracteristicas.map(x => [x.id, x.titulo, x.descripcion, x.decision]), [22, 90, '*', '*']));
    c.push(h2('2.3 Requerimientos'));
    c.push(h3('Funcionales'), table(['ID', 'Descripción', 'Criterio de aceptación', 'Controles'],
      S.requerimientos.filter(r => r.tipo === 'RF').map(r => [r.id, r.descripcion, r.criterio, r.controles]), [40, '*', '*', 60]));
    c.push(h3('No funcionales'), table(['ID', 'Categoría', 'Descripción', 'Criterio de aceptación', 'Controles'],
      S.requerimientos.filter(r => r.tipo === 'RNF').map(r => [r.id, r.categoria, r.descripcion, r.criterio, r.controles]), [40, 55, '*', '*', 60]));
    c.push(h2('2.4 Dependencias'), table(['Dependencia', 'Descripción', 'Impacto en la arquitectura'], pr.dependencias.map(x => [x.nombre, x.descripcion, x.impacto]), [90, '*', '*']));
    c.push(h2('2.5 Limitaciones'), table(['Tipo', 'Limitación', 'Impacto en la arquitectura'], pr.limitaciones.map(x => [x.tipo, x.descripcion, x.impacto]), [60, '*', '*']));

    /* 3. Alternativas cloud */
    c.push(h1('3. Alternativas cloud'));
    c.push(h2('3.1 Alternativas analizadas'));
    S.proveedores.forEach(x => c.push(h3(x.nombre), p(x.servicio)));
    c.push(h2('3.2 Tabla comparativa'));
    if (S.proveedores.length) {
      const w = Math.max(1, S.proveedores.length);
      c.push(table(['Criterio', ...S.proveedores.map(x => x.nombre)],
        A.CRITERIOS.map(([k, l]) => [{ text: l, bold: true }, ...S.proveedores.map(x => x[k])]), [75, ...Array(w).fill('*')], 7.5));
    } else c.push(empty());
    c.push(h2('3.3 Justificación de la selección'),
      { text: [{ text: 'Proveedor seleccionado: ', bold: true }, v(S.seleccion.proveedor)], style: 'p' },
      { text: [{ text: 'Requerimientos considerados: ', bold: true }, v(S.seleccion.requerimientos)], style: 'p' },
      p(S.seleccion.justificacion), h3('Gobierno TI y enfoque multicloud'), p(S.seleccion.gobiernoTI));

    /* 4. Controles NIST */
    c.push(h1('4. Controles NIST SP 800-53 Rev. 5'));
    c.push(h2('4.1 Componentes con control de acceso'), table(['Componente', 'Tipo', 'Control de acceso', 'Rol protector'],
      S.componentes.map(x => [x.nombre, x.tipo, x.controlAcceso, x.rolProtector]), [90, 55, '*', '*']));
    c.push(h2('4.2 Controles seleccionados'), table(['Código', 'Control', 'Riesgo mitigado', 'Punto de aplicación', 'Capa', 'Req.', 'Estado'],
      S.controles.map(x => [{ text: v(x.codigo), bold: true }, x.nombre, x.riesgo, x.punto, x.capa, x.requerimiento, x.estado]), [42, 60, '*', '*', 44, 38, 48], 7.5));
    c.push(h2('4.3 Justificación de los controles'));
    S.controles.forEach(x => c.push({
      stack: [
        { text: `${v(x.codigo)} — ${v(x.nombre)}`, bold: true, margin: [0, 4, 0, 2] },
        { text: [{ text: 'Justificación NIST: ', bold: true }, v(x.justificacion)], style: 'small' },
        { text: [{ text: 'Impacto: ', bold: true }, v(x.impacto)], style: 'small', margin: [0, 0, 0, 4] }
      ], unbreakable: true
    }));
    c.push(h2('4.4 Integración por capas'));
    A.OPT.capa.forEach(capa => {
      const cs = S.controles.filter(x => x.capa === capa);
      c.push(h3(`Capa ${capa}`), cs.length ? ul(cs.map(x => `${x.codigo} ${x.nombre}: ${x.punto}`)) : empty('Sin controles en esta capa.'));
    });

    /* 5. Implementación */
    c.push(h1('5. Implementación'));
    c.push(h2('5.1 Topología'), { text: [{ text: 'Región: ', bold: true }, v(inf.region), '    ', { text: 'Zona de disponibilidad: ', bold: true }, v(inf.zona)], style: 'p' },
      table(['Componente', 'Valor / configuración', 'Propósito'], inf.topologia.map(x => [x.componente, x.valor, x.proposito]), [90, '*', '*']));
    c.push(h2('5.2 Security Groups'), table(['Security Group', 'Puerto', 'Protocolo', 'Origen', 'Propósito'],
      inf.reglasSG.map(x => [x.sg, x.puerto, x.protocolo, x.origen, x.proposito]), [70, 40, 45, 90, '*']));
    c.push(h2('5.3 Endurecimiento y bitácora de implementación'), table(['Fecha', 'Categoría', 'Configuración', 'Comando / archivo', 'Rol', 'Tarea', 'Control', 'Evid.'],
      [...S.bitacora].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))).map(x => [A.fmtDate(x.fecha), x.categoria, x.configuracion,
        { text: v(x.comando), font: 'Roboto', fontSize: 6.5 }, x.rol, x.tarea, x.control, x.evidencia]), [44, 44, '*', '*', 42, 26, 36, 26], 7));
    if (S.bitacora.some(x => x.justificacion)) {
      c.push(h3('Justificación de cada configuración'), ul(S.bitacora.filter(x => x.justificacion).map(x => `${A.fmtDate(x.fecha)} · ${x.configuracion}: ${x.justificacion}`)));
    }
    c.push(h2('5.4 Disponibilidad'), h3('Justificación de la zona de disponibilidad'), p(inf.justificacionZona),
      table(['Acción', 'Detalle', 'Estado'], inf.disponibilidad.map(x => [x.accion, x.detalle, x.estado]), [100, '*', 55]));
    c.push(h2('5.5 Evidencias de implementación'), ...evidencias(S, 'Implementación'));

    /* 6. Validación */
    c.push(h1('6. Validación'));
    c.push(h2('6.1 Pruebas ejecutadas'), table(['ID', 'Prueba', 'Resultado esperado', 'Resultado obtenido', 'Estado', 'Control', 'Req.'],
      S.pruebas.map(x => [{ text: v(x.id), bold: true }, x.nombre, x.esperado, x.obtenido, x.estado, x.control, x.requerimiento]), [22, 70, '*', '*', 42, 48, 42], 7.5));
    S.pruebas.forEach(x => c.push({
      stack: [
        { text: `${v(x.id)} — ${v(x.nombre)}`, bold: true, margin: [0, 6, 0, 2] },
        { text: [{ text: 'Objetivo: ', bold: true }, v(x.objetivo)], style: 'small' },
        { text: 'Comando ejecutado:', bold: true, style: 'small' },
        { table: { widths: ['*'], body: [[{ text: v(x.comando), fontSize: 7.5, color: '#1f2933' }]] }, layout: { fillColor: () => '#f4f6f9', hLineColor: () => '#dde3ea', vLineColor: () => '#dde3ea' }, margin: [0, 1, 0, 2] },
        { text: [{ text: 'Esperado: ', bold: true }, v(x.esperado), '   ', { text: 'Obtenido: ', bold: true }, v(x.obtenido)], style: 'small' },
        { text: [{ text: 'Estado: ', bold: true }, v(x.estado), '   ', { text: 'Control NIST: ', bold: true }, v(x.control), '   ', { text: 'Evidencia: ', bold: true }, v(x.evidencia)], style: 'small' },
        { text: [{ text: 'Interpretación: ', bold: true }, v(x.interpretacion)], style: 'small', margin: [0, 0, 0, 4] }
      ], unbreakable: true
    }));
    c.push(h2('6.2 Verificación de controles'), table(['Control', 'Nombre', 'Estado del control', 'Pruebas que lo verifican', 'Resultado'],
      S.controles.map(ctrl => {
        const ps = S.pruebas.filter(x => A.refs(x.control).includes(ctrl.codigo));
        const res = ps.length ? ps.map(x => `${x.id}: ${x.estado}`).join(', ') : 'Sin prueba asociada';
        return [{ text: v(ctrl.codigo), bold: true }, ctrl.nombre, ctrl.estado, ps.map(x => x.id).join(', '), res];
      }), [44, '*', 60, 70, 100], 7.5));
    c.push(h2('6.3 Hallazgos y contraste con NIST'), table(['ID', 'Clasificación', 'Descripción', 'Req.', 'Control NIST', 'Riesgo / impacto', 'Corrección'],
      S.hallazgos.map(x => [{ text: v(x.id), bold: true }, x.clase, x.descripcion, x.requerimiento, x.control, `${v(x.riesgo)}\nImpacto: ${v(x.impacto)}`, x.correccion]),
      [30, 46, '*', 34, 40, '*', '*'], 7));
    c.push(h2('6.4 Evidencias de validación'), ...evidencias(S, 'Validación'));

    /* 7. Evaluación final */
    c.push(h1('7. Evaluación final'));
    c.push(h2('7.1 Análisis CIA'), table(['Dimensión', 'Controles', 'Pruebas', 'Análisis', 'Impacto operativo'],
      S.cia.map(x => [{ text: v(x.dimension), bold: true }, x.controles, x.pruebas, x.analisis, x.impacto]), [62, 60, 40, '*', '*'], 7.5));
    c.push(h2('7.2 Riesgos residuales'), table(['ID', 'Riesgo', 'Prob.', 'Impacto', 'Nivel', 'Impacto en continuidad', 'Tratamiento'],
      S.riesgos.map(x => [{ text: v(x.id), bold: true }, x.descripcion, x.probabilidad, x.impacto, x.nivel, x.continuidad, x.tratamiento]), [30, '*', 30, 34, 30, '*', '*'], 7.5));
    c.push(h2('7.3 Coherencia con Gobierno TI'), table(['Eje', 'Implementado', 'Evidencia', 'Referencia', 'Brecha'],
      S.gobiernoTI.map(x => [{ text: v(x.eje), bold: true }, x.implementado, x.evidencia, x.referencia, x.brecha]), [52, '*', 55, 70, '*'], 7.5));
    c.push(h2('7.4 Acciones de mejora'), table(['ID', 'Acción', 'Control NIST', 'Eje', 'Prioridad', 'Estado', 'Impacto'],
      S.mejoras.map(x => [{ text: v(x.id), bold: true }, x.accion, x.control, x.eje, x.prioridad, x.estado, x.impacto]), [30, '*', 50, 46, 38, 46, '*'], 7.5));
    c.push(...evidencias(S, 'Evaluación'));

    /* Conclusiones y referencias */
    c.push(h1('Conclusiones'), p(P.conclusiones));
    c.push(h1('Referencias'), ul(P.referencias));

    return {
      pageSize: 'LETTER',
      pageMargins: [45, 50, 45, 55],
      info: { title: `${v(P.titulo)} — ${v(P.estudiante)}`, author: v(P.estudiante), subject: v(P.asignatura) },
      header: (page) => (page === 1 ? null : { text: `${v(P.asignatura)} · ${v(P.caso)}`, fontSize: 7.5, color: '#6b7785', margin: [45, 22, 45, 0] }),
      footer: (page, pages) => (page === 1 ? null : {
        columns: [{ text: `${v(P.estudiante)} · N° de lista ${v(P.nn)} · Generado ${ahora}`, fontSize: 7.5, color: '#6b7785' },
          { text: `Página ${page} de ${pages}`, alignment: 'right', fontSize: 7.5, color: '#6b7785' }],
        margin: [45, 20, 45, 0]
      }),
      content: c,
      styles: {
        title: { fontSize: 22, bold: true, alignment: 'center' },
        h1: { fontSize: 16, bold: true, color: ROJO, margin: [0, 0, 0, 10] },
        h2: { fontSize: 12.5, bold: true, margin: [0, 10, 0, 5] },
        h3: { fontSize: 10.5, bold: true, color: '#374151', margin: [0, 6, 0, 3] },
        p: { fontSize: 10, lineHeight: 1.25, margin: [0, 0, 0, 6], alignment: 'justify' },
        small: { fontSize: 8.5, lineHeight: 1.2, margin: [0, 0, 0, 1] },
        th: { bold: true, fontSize: 8, color: '#374151' }
      },
      defaultStyle: { font: 'Roboto', fontSize: 9 }
    };
  }

  function fileName() {
    const P = window.APP.state().proyecto;
    const ap = String(P.estudiante || 'Estudiante').trim().split(/\s+/).slice(-2).join('_')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
    return `TI3062_Informe_${P.nn || 'NN'}_${ap}.pdf`;
  }

  window.generarPDF = function () {
    if (!window.pdfMake) { alert('No se pudo cargar la librería de PDF. Revisa tu conexión a Internet y recarga la página.'); return; }
    try {
      window.pdfMake.createPdf(build()).download(fileName());
    } catch (e) {
      console.error(e); alert('Error al generar el PDF: ' + e.message);
    }
  };
  window.PDF_BUILD = build;
})();
