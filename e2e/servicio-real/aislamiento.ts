import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Comprobaciones de aislamiento de las pruebas contra el servicio real
 * (fase 04, preparación de la fase 06). La activación de una variable de
 * entorno no basta: antes de ejecutar se verifica, y si algo no se cumple
 * la ejecución se detiene sin abrir el navegador.
 *
 * Variables obligatorias:
 *   E2E_SERVICIO_REAL=1
 *   E2E_BASE_URL                instancia de la Academia conectada al
 *                               proyecto de prueba (p. ej. http://127.0.0.1:3200/instituto-politecnico-meriadock/)
 *   E2E_SUPABASE_URL            URL del proyecto de Supabase de PRUEBA
 *   E2E_REF_NO_PRODUCCION       referencia de ese proyecto (subdominio)
 *   E2E_REF_PRODUCCION          referencia del proyecto de producción, para
 *                               comprobar que no es el destino
 *   E2E_PERFIL_NAVEGADOR        perfil de navegador persistente, fuera del
 *                               repositorio, sin otra instancia que lo use
 *
 * Ninguna de estas comprobaciones crea infraestructura ni escribe en
 * Supabase.
 */
export const DIRECTORIO_RESULTADOS = path.join(os.tmpdir(), 'meriadock-servicio-real');
const REGISTRO_ENLACES = path.join(DIRECTORIO_RESULTADOS, 'enlaces-usados.txt');

function exigir(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta ${nombre}: no se ejecutan las pruebas contra el servicio real.`);
  return valor;
}

function referencia(url: string): string {
  return new URL(url).hostname.split('.')[0];
}

/** Lee las variables públicas de los archivos .env del repositorio. */
function urlsDeEntornoLocal(raiz: string): string[] {
  return ['.env', '.env.local', '.env.production', '.env.production.local']
    .map((archivo) => path.join(raiz, archivo))
    .filter((ruta) => fs.existsSync(ruta))
    .flatMap((ruta) => fs.readFileSync(ruta, 'utf8').split('\n'))
    .map((linea) => linea.match(/^\s*NEXT_PUBLIC_SUPABASE_URL\s*=\s*"?([^"\s]+)"?/)?.[1])
    .filter((v): v is string => Boolean(v));
}

/** Comprueba que la instancia indicada se compiló contra el proyecto de prueba. */
async function instanciaConectadaAlProyecto(baseUrl: string, supabaseUrl: string, refProduccion: string) {
  const html = await (await fetch(new URL('login', baseUrl))).text();
  const scripts = Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g)).map((m) => new URL(m[1], baseUrl).toString());
  let encontrada = false;
  for (const src of scripts) {
    const codigo = await (await fetch(src)).text();
    if (codigo.includes(`${refProduccion}.supabase`)) {
      throw new Error('La instancia indicada apunta al proyecto de producción: ejecución detenida.');
    }
    if (codigo.includes(new URL(supabaseUrl).host)) encontrada = true;
  }
  if (!encontrada) {
    throw new Error('No se comprobó que la instancia use el proyecto de prueba indicado: ejecución detenida.');
  }
}

export async function comprobarAislamiento(raiz: string) {
  if (process.env.E2E_SERVICIO_REAL !== '1') throw new Error('E2E_SERVICIO_REAL no está activo.');
  const baseUrl = exigir('E2E_BASE_URL');
  const supabaseUrl = exigir('E2E_SUPABASE_URL');
  const refPrueba = exigir('E2E_REF_NO_PRODUCCION');
  const refProduccion = exigir('E2E_REF_PRODUCCION');
  const perfil = exigir('E2E_PERFIL_NAVEGADOR');

  // 1. El proyecto no es el de producción.
  if (referencia(supabaseUrl) !== refPrueba) {
    throw new Error('E2E_SUPABASE_URL no corresponde a E2E_REF_NO_PRODUCCION.');
  }
  if (refPrueba === refProduccion || supabaseUrl.includes(refProduccion)) {
    throw new Error('El proyecto indicado es el de producción: ejecución detenida.');
  }
  if (urlsDeEntornoLocal(raiz).some((url) => url.includes(refProduccion))) {
    // Configuración local de producción presente: se advierte, no se usa.
    console.warn('Aviso: el repositorio contiene configuración local de producción; esta ejecución no la usa.');
  }
  await instanciaConectadaAlProyecto(baseUrl, supabaseUrl, refProduccion);

  // 2. Perfil persistente: fuera del repositorio y sin otra instancia.
  const perfilAbsoluto = path.resolve(perfil);
  if (perfilAbsoluto.startsWith(path.resolve(raiz))) {
    throw new Error('E2E_PERFIL_NAVEGADOR no puede estar dentro del repositorio.');
  }
  if (['SingletonLock', 'SingletonSocket', 'lock', 'parent.lock'].some((f) => fs.existsSync(path.join(perfilAbsoluto, f)))) {
    throw new Error('El perfil de navegador está en uso por otra instancia: no se comparte en paralelo.');
  }

  // 3. Enlaces de un solo uso: no se reutilizan entre ejecuciones.
  fs.mkdirSync(DIRECTORIO_RESULTADOS, { recursive: true });
  const enlace = process.env.E2E_ENLACE_RECUPERACION;
  if (enlace) {
    const huella = createHash('sha256').update(enlace).digest('hex');
    const usados = fs.existsSync(REGISTRO_ENLACES) ? fs.readFileSync(REGISTRO_ENLACES, 'utf8').split('\n') : [];
    if (usados.includes(huella)) throw new Error('Ese enlace de recuperación ya se usó en una ejecución anterior.');
    fs.appendFileSync(REGISTRO_ENLACES, `${huella}\n`);
  }
}

const PATRONES_SENSIBLES = [
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, // JWT
  /access_token|refresh_token|code_verifier/i,
  /sb-[a-z0-9]+-auth-token/i,
  /[?&#]code=[A-Za-z0-9-]{8,}/,
];

/** Ningún resultado conserva credenciales, cookies ni tokens. */
export function comprobarResultadosLimpios() {
  if (!fs.existsSync(DIRECTORIO_RESULTADOS)) return;
  const hallazgos: string[] = [];
  const recorrer = (dir: string) => {
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, entrada.name);
      if (entrada.isDirectory()) recorrer(ruta);
      else if (ruta !== REGISTRO_ENLACES) {
        const contenido = fs.readFileSync(ruta).toString('latin1');
        if (PATRONES_SENSIBLES.some((p) => p.test(contenido))) hallazgos.push(ruta);
      }
    }
  };
  recorrer(DIRECTORIO_RESULTADOS);
  if (hallazgos.length) {
    throw new Error(`Resultados con datos sensibles (se deben eliminar): ${hallazgos.join(', ')}`);
  }
}
