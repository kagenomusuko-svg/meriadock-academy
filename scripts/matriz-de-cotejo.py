#!/usr/bin/env python3
"""Matriz de cotejo de los diplomados (fase 05, ampliación correctiva 01).

Genera la matriz en Markdown a partir del JSON de scripts/cotejo-de-fuentes.mjs
(código vigente) y, opcionalmente, del JSON del mismo cotejo ejecutado con el
código anterior, para señalar las tarjetas que cambiaron. Sólo usa títulos,
nombres de archivo, categorías y recuentos: ningún texto de los documentos,
pregunta, opción, clave ni explicación.

    python3 scripts/matriz-de-cotejo.py despues.json [antes.json] > matriz.md
"""
import json
import sys

AUTOEVALUACION = 'Autoevaluación de la sesión'
TITULO = ['sin-titulo', 'nombre-tecnico', 'varios-h1', 'titulo-distinto-del-encabezado', 'encabezado-organizativo', 'titulo-de-seccion-interna']
PROGRAMAS = {
    'autodeterminacion-causal': 'Autodeterminación causal',
    'disforia-de-la-identidad': 'Disforia de la identidad',
    'disociacion-del-ego': 'Disociación del ego',
}


def cargar(ruta):
    with open(ruta, encoding='utf-8') as f:
        return json.load(f)


def indice_previo(previo):
    if not previo:
        return {}
    return {
        (c['curso'], s['sesion'], r['archivo']): r
        for c in previo['cursos']
        for s in c['sesiones']
        for r in s['recursos']
    }


def comprobaciones(s):
    recursos = s['recursos']
    inc = [i for r in recursos for i in r['incidencias']]
    navegacion = True
    for i, r in enumerate(recursos):
        esperado_ant = recursos[i - 1]['tarjeta'] if i else '(sesión)'
        esperado_sig = recursos[i + 1]['tarjeta'] if i + 1 < len(recursos) else AUTOEVALUACION
        if r['anterior'] != esperado_ant or r['siguiente'] != esperado_sig:
            navegacion = False
    herramientas = [r for r in recursos if 'herramienta' in r['archivo'].lower()]
    ok = '✔'
    return {
        '1': ok if s['descubiertos'] == s['archivos'] else '✘',
        '2': ok if s['visibles'] == s['descubiertos'] - len(s['evaluaciones']) else '✘',
        '3': ok if 'categoria-distinta-de-su-carpeta' not in inc else '✘',
        '4': ok if not any(i in TITULO for i in inc) else '✘',
        '5': ok if not s['ordenDistintoDelDocumental'] else '✘',
        '6': ok if navegacion else '✘',
        '7': ok if len(s['evaluaciones']) == 1 and s['preguntas'] and recursos and recursos[-1]['siguiente'] == AUTOEVALUACION else '✘',
        '8': (ok if all(r['categoria'] == 'Trabajo privado' for r in herramientas) else '✘') if herramientas else '—',
        '9': ok if not s['omitidos'] and not s['duplicados'] else '✘',
        '10': ok if not any(i.startswith('metadatos-visibles') or i in ('nombre-tecnico', 'ruta-tecnica-en-el-texto', 'control-editorial-visible') for i in inc) else '✘',
        'excepcion': 'E-1' if ('ruta-tecnica-en-el-texto' in inc or 'control-editorial-visible' in inc) else '',
    }


def numero_de_sesion(nombre):
    return int(nombre.split('_')[1])


def main():
    despues = cargar(sys.argv[1])
    previo = indice_previo(cargar(sys.argv[2])) if len(sys.argv) > 2 else {}
    out = []
    w = out.append
    w('# Matriz de cotejo de los diplomados — Fase 05, ampliaciones correctivas 01 y 02')
    w('')
    w(f"Fuente: `{despues['fuente']}` (solo lectura). Generada con `scripts/cotejo-de-fuentes.mjs` y "
      '`scripts/matriz-de-cotejo.py`. Contiene sólo títulos, nombres de archivo, categorías y recuentos: '
      'ningún texto académico, pregunta, opción, clave ni explicación.')
    w('')
    w('Comprobaciones por sesión: **1** recursos descubiertos · **2** visibles · **3** categoría · '
      '**4** título visible · **5** orden académico · **6** navegación anterior/siguiente · '
      '**7** acceso a la autoevaluación (posición terminal) · **8** herramientas en «Trabajo privado» '
      '(— sin herramientas) · **9** sin omitidos ni duplicados · **10** sin nombres técnicos, metadatos editoriales, '
      'rutas internas del corpus ni control editorial visibles. '
      '**Exc.**: E-1 sin resolver (ruta interna del corpus o control editorial visible en el texto); '
      'resuelta en la ampliación correctiva 02 (informe 11): con el código vigente la columna queda vacía.')
    w('')
    total = {'sesiones': 0, 'recursos': 0}
    for c in despues['cursos']:
        nombre = PROGRAMAS.get(c['curso'], c['curso'])
        w(f"## {nombre}")
        w('')
        p = c['presentacion']
        w(f"Presentación del programa: {p['descubiertos']}/{p['archivos']} recursos descubiertos, "
          f"{len(p['omitidos'])} omitidos; incidencias: {sum(len(r['incidencias']) for r in p['recursos'])}.")
        w('')
        carpetas = [x for s_ in c['sesiones'] for x in s_['carpetasDeLecturas']]
        numeradas = [x for x in carpetas if x[:1].isdigit()]
        sin_carpeta = sorted(numero_de_sesion(s_['sesion']) for s_ in c['sesiones'] if not s_['carpetasDeLecturas'])
        w(f"Carpetas de lecturas: {len(carpetas)} ({len(numeradas)} numeradas, {len(carpetas) - len(numeradas)} sin número); "
          f"sesiones sin carpeta de lecturas: {', '.join(map(str, sin_carpeta)) or 'ninguna'}.")
        w('')
        w('| Sesión | Archivos | Visibles (C/L/A/P) | Preg. | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Exc. |')
        w('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
        for s in sorted(c['sesiones'], key=lambda x: numero_de_sesion(x['sesion'])):
            k = comprobaciones(s)
            pc = s['porCategoria']
            cat = f"{s['visibles']} ({pc.get('Contenido', 0)}/{pc.get('Lecturas', 0)}/{pc.get('Actividades', 0)}/{pc.get('Trabajo privado', 0)})"
            w(f"| {numero_de_sesion(s['sesion'])} | {s['archivos']} | {cat} | {s['preguntas']} | "
              + ' | '.join(k[str(i)] for i in range(1, 11)) + f" | {k['excepcion']} |")
            total['sesiones'] += 1
            total['recursos'] += s['descubiertos']
        w('')
    w(f"**Total:** {total['sesiones']} sesiones, {total['recursos']} recursos descubiertos.")
    w('')
    w('## Anexo · Títulos y orden de navegación por sesión')
    w('')
    w('Orden de lectura de la sesión, de la primera tarjeta a la autoevaluación (siempre terminal). '
      '«Encabezado» sólo se indica cuando difiere de la tarjeta (lecturas externas: «obra · fragmento»). '
      '«Antes» indica la tarjeta del código anterior cuando cambió.')
    w('')
    for c in despues['cursos']:
        nombre = PROGRAMAS.get(c['curso'], c['curso'])
        for s in sorted(c['sesiones'], key=lambda x: numero_de_sesion(x['sesion'])):
            w(f"### {nombre} · Sesión {numero_de_sesion(s['sesion'])}")
            w('')
            notas = []
            if s['carpetasDeLecturas']:
                notas.append('carpetas de lecturas: ' + ', '.join(f'`{x}`' for x in s['carpetasDeLecturas']))
            else:
                notas.append('sin carpeta de lecturas')
            if s['herramientasNumeradasTrasLaEvaluacion']:
                notas.append('herramienta numerada después de la evaluación (se presenta antes de la autoevaluación)')
            if s['sinNumero']:
                notas.append(f"{len(s['sinNumero'])} archivo(s) sin número de orden")
            w('Notas: ' + '; '.join(notas) + '.')
            w('')
            w('| # | Archivo | Categoría | Tarjeta | Encabezado | Lectura | Antes |')
            w('|---|---|---|---|---|---|---|')
            for r in s['recursos']:
                enc = r['h1'] if r['h1'] != r['tarjeta'] else ''
                lec = r['lectura']['tipo'] if r['lectura'] else ''
                if r.get('categoriaCorregida'):
                    lec = (lec + ' · categoría corregida').strip(' ·')
                antes = previo.get((c['curso'], s['sesion'], r['archivo']))
                cambio = antes['tarjeta'] if antes and antes['tarjeta'] != r['tarjeta'] else ''
                celdas = [str(r['posicion']), f"`{r['archivo']}`", r['categoria'], r['tarjeta'], enc, lec, cambio]
                w('| ' + ' | '.join(x.replace('|', '\\|') for x in celdas) + ' |')
            w(f"| — | `{s['evaluaciones'][0] if s['evaluaciones'] else '—'}` | Evaluación | {AUTOEVALUACION} ({s['preguntas']} preguntas) |  |  |  |")
            w('')
    sys.stdout.write('\n'.join(out) + '\n')


if __name__ == '__main__':
    main()
