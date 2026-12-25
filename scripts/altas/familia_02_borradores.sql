-- Alta en borrador de los 23 programas de estudio autónomo de la familia 02
-- (6 diplomados, 14 cursos y 3 talleres). Ejecutar completo en el editor SQL
-- del proyecto Supabase de Academia. Contrato: docs/ALTA_DE_NUEVOS_CURSOS.md,
-- §§5-8 bis.
--
-- - Todo queda en «draft»: nada se publica.
-- - Sin autoevaluaciones, claves ni requisitos (`is_required = false`): el
--   programa no acredita ni emite constancia.
-- - `access_mode = 'restricted'` es un valor provisional, el más cerrado; la
--   modalidad de acceso, el precio y la carga horaria están por decidir.
-- - Sólo inserta lo que falta: no actualiza ni borra filas. Se puede repetir.
--   Si un slug ya pertenece a otro programa o ya no está en borrador, lo omite
--   y lo avisa.
-- - Si el esquema no coincide con el contrato, se detiene sin escribir nada.

do $alta$
declare
  programas constant jsonb := $datos$[
{
 "slug": "diplomado-en-liderazgo-y-direccion-de-equipos",
 "titulo": "Diplomado en Liderazgo y Dirección de Equipos",
 "descripcion": "Qué puso quien dirige, qué hizo cada quien y qué no se sabe: lectura y ejercicios sobre equipos inventados. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Lo que pongo y lo que recibo",
   "carpeta": "Sesion_01_Lo_que_pongo_y_lo_que_recibo"
  },
  {
   "titulo": "Encomendar en un equipo",
   "carpeta": "Sesion_02_Encomendar_en_un_equipo"
  },
  {
   "titulo": "Revisar, ajustar y relevar",
   "carpeta": "Sesion_03_Revisar_ajustar_y_relevar"
  },
  {
   "titulo": "Coordinar saberes y decisiones",
   "carpeta": "Sesion_04_Coordinar_saberes_y_decisiones"
  },
  {
   "titulo": "Evaluar trabajos, no personas",
   "carpeta": "Sesion_05_Evaluar_trabajos_no_personas"
  },
  {
   "titulo": "Responder y rediseñar",
   "carpeta": "Sesion_06_Responder_y_redisenar"
  }
 ]
},
{
 "slug": "delegacion-efectiva-de-responsabilidades",
 "titulo": "Curso en Delegación Efectiva de Responsabilidades",
 "descripcion": "Qué se entrega, qué se conserva, cómo se verifica y quién atiende una falla: cómo escribir un encargo completo. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué entrego y qué conservo",
   "carpeta": "Sesion_01_Que_entrego_y_que_conservo"
  },
  {
   "titulo": "Medios y verificación",
   "carpeta": "Sesion_02_Medios_y_verificacion"
  },
  {
   "titulo": "Revisar, ajustar y relevar",
   "carpeta": "Sesion_03_Revisar_ajustar_y_relevar"
  },
  {
   "titulo": "Cuando algo falla",
   "carpeta": "Sesion_04_Cuando_algo_falla"
  }
 ]
},
{
 "slug": "toma-de-decisiones-gerenciales",
 "titulo": "Curso en Toma de Decisiones Gerenciales",
 "descripcion": "Decidir entre opciones que existen, con lo que falta por saber a la vista, y seguir la medida hasta quien debía recibirla. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué se decide y qué se puede mover",
   "carpeta": "Sesion_01_Que_se_decide_y_que_se_puede_mover"
  },
  {
   "titulo": "Vías que operan",
   "carpeta": "Sesion_02_Vias_que_operan"
  },
  {
   "titulo": "Lo que no se encontró",
   "carpeta": "Sesion_03_Lo_que_no_se_encontro"
  },
  {
   "titulo": "Elegir, seguir y revisar",
   "carpeta": "Sesion_04_Elegir_seguir_y_revisar"
  }
 ]
},
{
 "slug": "diplomado-en-diseno-de-estructuras-organizacionales",
 "titulo": "Diplomado en Diseño de Estructuras Organizacionales",
 "descripcion": "Lo que hay debajo de las casillas del organigrama: recorridos, controles, puestos y cambios con salida de regreso. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Del organigrama al campo",
   "carpeta": "Sesion_01_Del_organigrama_al_campo"
  },
  {
   "titulo": "Lo que no se ve desde dentro",
   "carpeta": "Sesion_02_Lo_que_no_se_ve_desde_dentro"
  },
  {
   "titulo": "Qué hace probable el diseño",
   "carpeta": "Sesion_03_Que_hace_probable_el_diseno"
  },
  {
   "titulo": "Lo que nadie decidió",
   "carpeta": "Sesion_04_Lo_que_nadie_decidio"
  },
  {
   "titulo": "Puestos que otra persona puede ocupar",
   "carpeta": "Sesion_05_Puestos_que_otra_persona_puede_ocupar"
  },
  {
   "titulo": "Servicios externos, cambio y defensa",
   "carpeta": "Sesion_06_Servicios_externos_cambio_y_defensa"
  }
 ]
},
{
 "slug": "diplomado-en-gestion-de-la-responsabilidad-organizacional",
 "titulo": "Diplomado en Gestión de la Responsabilidad Organizacional",
 "descripcion": "Distinguir, acto por acto, qué hizo cada quien, qué podía hacer y qué dispuso la organización. No es asesoría jurídica. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "La organización también responde",
   "carpeta": "Sesion_01_La_organizacion_tambien_responde"
  },
  {
   "titulo": "Del cargo al acto",
   "carpeta": "Sesion_02_Del_cargo_al_acto"
  },
  {
   "titulo": "Una pendiente que otro trazó",
   "carpeta": "Sesion_03_Una_pendiente_que_otro_trazo"
  },
  {
   "titulo": "Cuándo pesa más quien ejecutó",
   "carpeta": "Sesion_04_Cuando_pesa_mas_quien_ejecuto"
  },
  {
   "titulo": "Atribuir mal también causa daño",
   "carpeta": "Sesion_05_Atribuir_mal_tambien_causa_dano"
  },
  {
   "titulo": "Expediente con réplica",
   "carpeta": "Sesion_06_Expediente_con_replica"
  }
 ]
},
{
 "slug": "diagnostico-de-problemas-organizacionales",
 "titulo": "Curso en Diagnóstico de Problemas Organizacionales",
 "descripcion": "Escribir diagnósticos de una situación, no de personas, que otra persona pueda comprobar o contradecir. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "De la queja a la pregunta",
   "carpeta": "Sesion_01_De_la_queja_a_la_pregunta"
  },
  {
   "titulo": "Cómo se formó, qué lo sostiene",
   "carpeta": "Sesion_02_Como_se_formo_que_lo_sostiene"
  },
  {
   "titulo": "Lo que no encontramos",
   "carpeta": "Sesion_03_Lo_que_no_encontramos"
  },
  {
   "titulo": "Un diagnóstico que otro revisa",
   "carpeta": "Sesion_04_Un_diagnostico_que_otro_revisa"
  }
 ]
},
{
 "slug": "gestion-de-la-cultura-organizacional",
 "titulo": "Curso en Gestión de la Cultura Organizacional",
 "descripcion": "Las costumbres de una organización como prácticas que se pueden ver, fechar y discutir, sin adjetivos. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "De «así somos» a una práctica",
   "carpeta": "Sesion_01_De_asi_somos_a_una_practica"
  },
  {
   "titulo": "De dónde viene y qué sostiene",
   "carpeta": "Sesion_02_De_donde_viene_y_que_sostiene"
  },
  {
   "titulo": "Lo que no se ve desde dentro",
   "carpeta": "Sesion_03_Lo_que_no_se_ve_desde_dentro"
  },
  {
   "titulo": "Cambiar poco y saber si llegó",
   "carpeta": "Sesion_04_Cambiar_poco_y_saber_si_llego"
  }
 ]
},
{
 "slug": "evaluacion-de-dependencias-operativas",
 "titulo": "Curso en Evaluación de Dependencias Operativas",
 "descripcion": "De qué depende que algo ocurra mañana, qué se cae primero y cómo escribir un plan que quepa en una página. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Una operación y lo que necesita",
   "carpeta": "Sesion_01_Una_operacion_y_lo_que_necesita"
  },
  {
   "titulo": "Alternativas que llegan",
   "carpeta": "Sesion_02_Alternativas_que_llegan"
  },
  {
   "titulo": "Servicios, permisos y personas",
   "carpeta": "Sesion_03_Servicios_permisos_y_personas"
  },
  {
   "titulo": "Continuidad probada",
   "carpeta": "Sesion_04_Continuidad_probada"
  }
 ]
},
{
 "slug": "gestion-de-la-confianza-empresarial",
 "titulo": "Curso en Gestión de la Confianza Empresarial",
 "descripcion": "Qué te encargan, en qué pueden contar contigo y qué hacer el día que fallas, sin índices ni fórmulas. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué nos encomiendan",
   "carpeta": "Sesion_01_Que_nos_encomiendan"
  },
  {
   "titulo": "Actos, reconocimiento y valoración",
   "carpeta": "Sesion_02_Actos_reconocimiento_y_valoracion"
  },
  {
   "titulo": "Responder a una falla",
   "carpeta": "Sesion_03_Responder_a_una_falla"
  },
  {
   "titulo": "Un caso y sus límites",
   "carpeta": "Sesion_04_Un_caso_y_sus_limites"
  }
 ]
},
{
 "slug": "analisis-de-fallas-en-procesos-colectivos",
 "titulo": "Curso en Análisis de Fallas en Procesos Colectivos",
 "descripcion": "Reconstruir qué pasó entre lo que salió y lo que llegó, sin buscar una causa única ni un culpable. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué falló y por dónde pasó",
   "carpeta": "Sesion_01_Que_fallo_y_por_donde_paso"
  },
  {
   "titulo": "Quitar un nodo y ver qué queda",
   "carpeta": "Sesion_02_Quitar_un_nodo_y_ver_que_queda"
  },
  {
   "titulo": "Lo que abrió la puerta y lo que no la cerró",
   "carpeta": "Sesion_03_Lo_que_abrio_la_puerta_y_lo_que_no_la_cerro"
  },
  {
   "titulo": "Un informe que las áreas pueden corregir",
   "carpeta": "Sesion_04_Un_informe_que_las_areas_pueden_corregir"
  }
 ]
},
{
 "slug": "confianza-institucional-y-cadenas-de-encomienda",
 "titulo": "Curso en Confianza Institucional y Cadenas de Encomienda",
 "descripcion": "Dónde deja de saberse qué pasó con un encargo que recorre sucursales, oficinas o sistemas. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "¿Quién abrió la caja?",
   "carpeta": "Sesion_01_Quien_abrio_la_caja"
  },
  {
   "titulo": "Lo que alguien puede comprobar",
   "carpeta": "Sesion_02_Lo_que_alguien_puede_comprobar"
  },
  {
   "titulo": "El primer día de alguien designado",
   "carpeta": "Sesion_03_El_primer_dia_de_alguien_designado"
  },
  {
   "titulo": "Una respuesta que nadie escribió",
   "carpeta": "Sesion_04_Una_respuesta_que_nadie_escribio"
  }
 ]
},
{
 "slug": "especializacion-de-responsabilidades",
 "titulo": "Curso en Especialización de Responsabilidades",
 "descripcion": "A dónde se van el tiempo y la responsabilidad cuando cambia quién hace qué, con herramienta nueva o sin ella. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "De dónde sale el tiempo",
   "carpeta": "Sesion_01_De_donde_sale_el_tiempo"
  },
  {
   "titulo": "Lo que aún nadie asumió",
   "carpeta": "Sesion_02_Lo_que_aun_nadie_asumio"
  },
  {
   "titulo": "Una herramienta entra en el trabajo",
   "carpeta": "Sesion_03_Una_herramienta_entra_en_el_trabajo"
  },
  {
   "titulo": "Con qué puede contarse después",
   "carpeta": "Sesion_04_Con_que_puede_contarse_despues"
  }
 ]
},
{
 "slug": "prestigio-de-la-organizacion",
 "titulo": "Curso en Prestigio de la Organización",
 "descripcion": "Qué hay detrás de un buen nombre: en qué se puede contar con alguien, cómo se sabe y quién lo hizo posible. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Contar con, conocer y valorar",
   "carpeta": "Sesion_01_Contar_con_conocer_y_valorar"
  },
  {
   "titulo": "Una regularidad con pruebas",
   "carpeta": "Sesion_02_Una_regularidad_con_pruebas"
  },
  {
   "titulo": "Quién hizo posible qué",
   "carpeta": "Sesion_03_Quien_hizo_posible_que"
  },
  {
   "titulo": "Lo que puede decirse y lo que no",
   "carpeta": "Sesion_04_Lo_que_puede_decirse_y_lo_que_no"
  }
 ]
},
{
 "slug": "diplomado-en-diseno-institucional-y-jerarquia-causal",
 "titulo": "Diplomado en Diseño Institucional y Jerarquía Causal",
 "descripcion": "Qué pesó más, lo que alguien hizo o lo que ya estaba puesto: una cadena, una comparación y un límite, sobre casos inventados. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Un resultado y quien lo examina",
   "carpeta": "Sesion_01_Un_resultado_y_quien_lo_examina"
  },
  {
   "titulo": "La cadena y sus límites",
   "carpeta": "Sesion_02_La_cadena_y_sus_limites"
  },
  {
   "titulo": "Diseño, ejecución y organización",
   "carpeta": "Sesion_03_Diseno_ejecucion_y_organizacion"
  },
  {
   "titulo": "El campo que nadie ve completo",
   "carpeta": "Sesion_04_El_campo_que_nadie_ve_completo"
  },
  {
   "titulo": "Qué hacía probable el diseño",
   "carpeta": "Sesion_05_Que_hacia_probable_el_diseno"
  },
  {
   "titulo": "Dictamen, réplica y defensa",
   "carpeta": "Sesion_06_Dictamen_replica_y_defensa"
  }
 ]
},
{
 "slug": "sustituibilidad-de-posiciones-y-personas-clave",
 "titulo": "Curso en Sustituibilidad de Posiciones y Personas Clave",
 "descripcion": "«Sin ella, esto se cae»: cómo averiguarlo sin calificar a nadie, y cómo escribir «no lo sabemos». No sirve para decidir quién se queda. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "De la persona a la intervención",
   "carpeta": "Sesion_01_De_la_persona_a_la_intervencion"
  },
  {
   "titulo": "Comparar ocupantes",
   "carpeta": "Sesion_02_Comparar_ocupantes"
  },
  {
   "titulo": "Ensayar una ausencia",
   "carpeta": "Sesion_03_Ensayar_una_ausencia"
  },
  {
   "titulo": "Cuando no hay con qué comparar",
   "carpeta": "Sesion_04_Cuando_no_hay_con_que_comparar"
  }
 ]
},
{
 "slug": "personalidad-juridica-y-responsabilidad-de-la-organizacion",
 "titulo": "Curso en Personalidad Jurídica y Responsabilidad de la Organización",
 "descripcion": "«La empresa decidió»: qué hizo la organización, qué hizo alguien y qué se está dando por hecho. No es asesoría jurídica. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Cuatro maneras de decir «persona»",
   "carpeta": "Sesion_01_Cuatro_maneras_de_decir_persona"
  },
  {
   "titulo": "Lo que hace una organización y no hace nadie",
   "carpeta": "Sesion_02_Lo_que_hace_una_organizacion_y_no_hace_nadie"
  },
  {
   "titulo": "Un postulado con tres premisas",
   "carpeta": "Sesion_03_Un_postulado_con_tres_premisas"
  },
  {
   "titulo": "Limitar no es ausentarse",
   "carpeta": "Sesion_04_Limitar_no_es_ausentarse"
  }
 ]
},
{
 "slug": "diplomado-en-compliance-causal-organizacional",
 "titulo": "Diplomado en Compliance Causal Organizacional",
 "descripcion": "Para qué era la medida, por qué iba a funcionar, qué cambió de verdad y cuándo quitarla. No certifica cumplimiento normativo. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué se quiere y qué no debe perderse",
   "carpeta": "Sesion_01_Que_se_quiere_y_que_no_debe_perderse"
  },
  {
   "titulo": "Qué prueba cada cosa",
   "carpeta": "Sesion_02_Que_prueba_cada_cosa"
  },
  {
   "titulo": "Por qué funcionaría",
   "carpeta": "Sesion_03_Por_que_funcionaria"
  },
  {
   "titulo": "Lo que volvería a ocurrir con otra persona",
   "carpeta": "Sesion_04_Lo_que_volveria_a_ocurrir_con_otra_persona"
  },
  {
   "titulo": "Del acuerdo al cambio",
   "carpeta": "Sesion_05_Del_acuerdo_al_cambio"
  },
  {
   "titulo": "Expediente de intervención",
   "carpeta": "Sesion_06_Expediente_de_intervencion"
  }
 ]
},
{
 "slug": "contabilidad-ontologica-de-la-organizacion",
 "titulo": "Curso en Contabilidad Ontológica de la Organización",
 "descripcion": "Un registro de actos, responsabilidades asumidas y cambios de una organización. No es contabilidad financiera ni dictamen contable. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué cuenta como esta organización",
   "carpeta": "Sesion_01_Que_cuenta_como_esta_organizacion"
  },
  {
   "titulo": "Partidas: relaciones, no adjetivos",
   "carpeta": "Sesion_02_Partidas_relaciones_no_adjetivos"
  },
  {
   "titulo": "Qué tan sostenida está cada partida",
   "carpeta": "Sesion_03_Que_tan_sostenida_esta_cada_partida"
  },
  {
   "titulo": "Un registro que cambia",
   "carpeta": "Sesion_04_Un_registro_que_cambia"
  }
 ]
},
{
 "slug": "continuidad-sucesion-y-adquisicion-de-organizaciones",
 "titulo": "Curso en Continuidad, Sucesión y Adquisición de Organizaciones",
 "descripcion": "Qué se recibe, qué depende de personas y qué habrá que construir otra vez cuando una organización cambia de manos. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Qué compra quien compra",
   "carpeta": "Sesion_01_Que_compra_quien_compra"
  },
  {
   "titulo": "Qué sigue el lunes",
   "carpeta": "Sesion_02_Que_sigue_el_lunes"
  },
  {
   "titulo": "Lo que otros hicieron posible",
   "carpeta": "Sesion_03_Lo_que_otros_hicieron_posible"
  },
  {
   "titulo": "Llegar, salir y dejar listo",
   "carpeta": "Sesion_04_Llegar_salir_y_dejar_listo"
  }
 ]
},
{
 "slug": "diplomado-en-estudio-ontologico-de-la-organizacion-como-ego-colectivo",
 "titulo": "Diplomado en Estudio Ontológico de la Organización como Ego Colectivo",
 "descripcion": "Lectura lenta de lo que la obra de Miguel Hilario Olvera Aguilar dice sobre la organización, en libros que no lo dicen siempre igual. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Dos maneras de decir «nosotros»",
   "carpeta": "Sesion_01_Dos_maneras_de_decir_nosotros"
  },
  {
   "titulo": "Ser dos no es una suma",
   "carpeta": "Sesion_02_Ser_dos_no_es_una_suma"
  },
  {
   "titulo": "El taller y la institución",
   "carpeta": "Sesion_03_El_taller_y_la_institucion"
  },
  {
   "titulo": "El Estado como escala de comparación",
   "carpeta": "Sesion_04_El_Estado_como_escala_de_comparacion"
  },
  {
   "titulo": "Estados límite",
   "carpeta": "Sesion_05_Estados_limite"
  },
  {
   "titulo": "Lo que queda abierto",
   "carpeta": "Sesion_06_Lo_que_queda_abierto"
  }
 ]
},
{
 "slug": "taller-de-reconstruccion-de-fallas-organizacionales",
 "titulo": "Taller de Reconstrucción de Fallas Organizacionales",
 "descripcion": "Leer un expediente por entregas, sostener una versión y decir qué se mueve con cada documento nuevo. Da comprensión, no práctica. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Guía introductoria",
   "carpeta": "Sesion_01_Guia_introductoria"
  },
  {
   "titulo": "Nivel 1. Marcos Olmo",
   "carpeta": "Sesion_02_Marcos_Olmo"
  },
  {
   "titulo": "Nivel 2. Las Jacarandas",
   "carpeta": "Sesion_03_Las_Jacarandas"
  },
  {
   "titulo": "Nivel 3. Lo que nadie ve entero",
   "carpeta": "Sesion_04_Lo_que_nadie_ve_entero"
  }
 ]
},
{
 "slug": "taller-de-simulacion-de-direccion-y-encomiendas",
 "titulo": "Taller de Simulación de Dirección y Encomiendas",
 "descripcion": "Las situaciones de un taller de dirección, leídas y escritas a solas. Da comprensión, no práctica. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Guía introductoria",
   "carpeta": "Sesion_01_Guia_introductoria"
  },
  {
   "titulo": "Nivel 1. Encomendar y revisar",
   "carpeta": "Sesion_02_Encomendar_y_revisar"
  },
  {
   "titulo": "Nivel 2. Coordinar y responder",
   "carpeta": "Sesion_03_Coordinar_y_responder"
  },
  {
   "titulo": "Nivel 3. Rediseñar y transferir",
   "carpeta": "Sesion_04_Redisenar_y_transferir"
  }
 ]
},
{
 "slug": "taller-de-rediseno-de-incentivos-y-procesos",
 "titulo": "Taller de Rediseño de Incentivos y Procesos",
 "descripcion": "Cambiar una sola cosa en un caso inventado, escribir qué pasará y comparar con lo ocurrido. Da comprensión, no práctica. Estudio autónomo. No acredita competencias ni emite constancia.",
 "sesiones": [
  {
   "titulo": "Guía introductoria",
   "carpeta": "Sesion_01_Guia_introductoria"
  },
  {
   "titulo": "Nivel 1. Un incentivo",
   "carpeta": "Sesion_02_Un_incentivo"
  },
  {
   "titulo": "Nivel 2. Un proceso y sus vías de verificación",
   "carpeta": "Sesion_03_Un_proceso_y_sus_vias_de_verificacion"
  },
  {
   "titulo": "Nivel 3. Las funciones de un área",
   "carpeta": "Sesion_04_Las_funciones_de_un_area"
  }
 ]
}
]$datos$;
  repositorio constant text := 'kagenomusuko-svg/diplomados';
  p jsonb;
  s record;
  faltantes text;
  curso record;
  v_curso_id public.courses.id%type;
  v_modulo_id public.course_modules.id%type;
begin
  -- 1. Columnas que se escriben y que no existen, o que son obligatorias, no
  --    tienen valor por omisión y no se escriben.
  with escritas(tabla, columna) as (
    select t, unnest(c) from (values
      ('courses', array['title','slug','description','status','access_mode','source_repository','source_root','academic_hours','published_at']),
      ('course_modules', array['course_id','title','position','status','slug','source_path']),
      ('lessons', array['course_id','module_id','title','slug','kind','position','status','is_required','source_path'])
    ) as v(t, c)
  ), reales as (
    select table_name::text as tabla, column_name::text as columna,
           is_nullable = 'NO' and column_default is null and is_identity = 'NO' and is_generated = 'NEVER' as obligatoria
      from information_schema.columns
     where table_schema = 'public' and table_name in ('courses', 'course_modules', 'lessons')
  )
  select string_agg(coalesce(e.tabla, r.tabla) || '.' || coalesce(e.columna, r.columna)
                    || case when r.columna is null then ' (no existe)' else ' (obligatoria)' end, ', ')
    into faltantes
    from escritas e full join reales r on r.tabla = e.tabla and r.columna = e.columna
   where r.columna is null or (e.columna is null and r.obligatoria);
  if faltantes is not null then
    raise exception 'El esquema no coincide con el contrato de alta: %', faltantes;
  end if;

  -- 2. Alta por programa.
  for p in select * from jsonb_array_elements(programas) loop
    select id, status::text as status, source_repository, source_root
      into curso from public.courses where slug = p->>'slug';
    if found then
      if curso.status <> 'draft'
         or curso.source_repository is distinct from repositorio
         or curso.source_root is distinct from p->>'slug' then
        raise notice 'Omitido %: el slug ya existe y no es un borrador de esta alta.', p->>'slug';
        continue;
      end if;
      v_curso_id := curso.id;
    else
      insert into public.courses
        (title, slug, description, status, access_mode, source_repository, source_root, academic_hours, published_at)
      values
        (p->>'titulo', p->>'slug', p->>'descripcion', 'draft', 'restricted', repositorio, p->>'slug', null, null)
      returning id into v_curso_id;
    end if;

    for s in
      select t.ordinality::int as n, t.value->>'titulo' as titulo,
             (p->>'slug') || '/' || (t.value->>'carpeta') as ruta
        from jsonb_array_elements(p->'sesiones') with ordinality as t
    loop
      select id into v_modulo_id from public.course_modules
       where course_id = v_curso_id and slug = 'sesion-' || s.n;
      if not found then
        insert into public.course_modules (course_id, title, position, status, slug, source_path)
        values (v_curso_id, s.titulo, s.n, 'draft', 'sesion-' || s.n, s.ruta)
        returning id into v_modulo_id;
      end if;
      if not exists (select 1 from public.lessons where module_id = v_modulo_id and slug = 'recorrido-completo') then
        insert into public.lessons
          (course_id, module_id, title, slug, kind, position, status, is_required, source_path)
        values
          (v_curso_id, v_modulo_id, 'Recorrido de la sesión', 'recorrido-completo', 'supplemental', 999, 'draft', false, s.ruta);
      end if;
    end loop;
  end loop;
end
$alta$;

-- Comprobación: 23 filas, todas en «draft», con 6 sesiones los diplomados y 4
-- los demás; tantos recorridos como sesiones y cero requisitos.
select c.title, c.slug, c.status, c.access_mode,
       count(distinct m.id) as sesiones,
       count(l.id) as recorridos,
       count(l.id) filter (where l.is_required) as requisitos,
       (select count(*) from public.assessments a where a.course_id = c.id) as autoevaluaciones
  from public.courses c
  left join public.course_modules m on m.course_id = c.id
  left join public.lessons l on l.module_id = m.id
 where c.slug in (
   'diplomado-en-liderazgo-y-direccion-de-equipos',
   'delegacion-efectiva-de-responsabilidades',
   'toma-de-decisiones-gerenciales',
   'diplomado-en-diseno-de-estructuras-organizacionales',
   'diplomado-en-gestion-de-la-responsabilidad-organizacional',
   'diagnostico-de-problemas-organizacionales',
   'gestion-de-la-cultura-organizacional',
   'evaluacion-de-dependencias-operativas',
   'gestion-de-la-confianza-empresarial',
   'analisis-de-fallas-en-procesos-colectivos',
   'confianza-institucional-y-cadenas-de-encomienda',
   'especializacion-de-responsabilidades',
   'prestigio-de-la-organizacion',
   'diplomado-en-diseno-institucional-y-jerarquia-causal',
   'sustituibilidad-de-posiciones-y-personas-clave',
   'personalidad-juridica-y-responsabilidad-de-la-organizacion',
   'diplomado-en-compliance-causal-organizacional',
   'contabilidad-ontologica-de-la-organizacion',
   'continuidad-sucesion-y-adquisicion-de-organizaciones',
   'diplomado-en-estudio-ontologico-de-la-organizacion-como-ego-colectivo',
   'taller-de-reconstruccion-de-fallas-organizacionales',
   'taller-de-simulacion-de-direccion-y-encomiendas',
   'taller-de-rediseno-de-incentivos-y-procesos'
 )
 group by c.id, c.title, c.slug, c.status, c.access_mode
 order by c.title;

-- Publicación de un programa, sólo cuando esté decidida (acceso, precio y
-- fecha): pasar a «published» su fila de `courses` (con `published_at` y el
-- `access_mode` definitivo), sus `course_modules` y sus `lessons`.
