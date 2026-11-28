/**
 * Best-effort inference of the Mexican state from a messy `location` slug
 * (e.g. "monterrey_nl", "guadalajara_jalisco", "coyoacan_cdmx", "mexico_city",
 * "cuauhtemoc", "ecatepec_de_morelos_edomex", "san_luis_potosi_slp", …).
 *
 * The scraped `location` has no dedicated state column; many values carry an
 * explicit state suffix/name, others are just city names, and some are junk or
 * foreign places. We map explicit state tokens + well-known cities and ignore
 * anything we can't confidently place. Non-Mexican or unknown -> null.
 *
 * IMPORTANT: matching is done on `_`-separated tokens, NOT substrings, so e.g.
 * "nuevo_leon" (state name) never matches inside "nuevo_leon_mexico".
 */

export const MEXICAN_STATES = [
  "Aguascalientes",
  "Baja California",
  "Baja California Sur",
  "Campeche",
  "Chiapas",
  "Chihuahua",
  "Ciudad de México",
  "Coahuila",
  "Colima",
  "Durango",
  "Estado de México",
  "Guanajuato",
  "Guerrero",
  "Hidalgo",
  "Jalisco",
  "Michoacán",
  "Morelos",
  "Nayarit",
  "Nuevo León",
  "Oaxaca",
  "Puebla",
  "Querétaro",
  "Quintana Roo",
  "San Luis Potosí",
  "Sinaloa",
  "Sonora",
  "Tabasco",
  "Tamaulipas",
  "Tlaxcala",
  "Veracruz",
  "Yucatán",
  "Zacatecas",
] as const;

export type MexicanState = (typeof MEXICAN_STATES)[number];

// Normalize: lowercase, strip accents, non-alnum -> single "_".
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// canonical state -> alias tokens / city names (all normalized form).
const ALIASES: Record<MexicanState, string[]> = {
  Aguascalientes: ["ags", "aguascalientes"],
  "Baja California": ["bc", "baja_california", "mexicali", "tijuana", "ensenada", "tecate", "rosarito", "playas_de_rosarito"],
  "Baja California Sur": ["bcs", "baja_california_sur", "la_paz", "los_cabos", "cabo_san_lucas", "san_jose_del_cabo", "santa_rosalia"],
  Campeche: ["camp", "campeche", "ciudad_del_carmen", "champoton", "escarcega"],
  Chiapas: ["chis", "chiapas", "tuxtla_gutierrez", "san_cristobal_de_las_casas", "tapachula", "comitan", "villaflores", "palenque"],
  Chihuahua: ["chih", "chihuahua", "ciudad_juarez", "juarez_chih", "juarez_chihuahua", "delicias", "cuauhtemoc_chih", "nuevo_casas_grandes", "parral"],
  "Ciudad de México": [
    "cdmx", "cmx", "df", "mexico_city", "ciudad_de_mexico", "ciudad_mexico",
    // alcaldías
    "alvaro_obregon", "azcapotzalco", "benito_juarez", "coyoacan", "cuajimalpa", "cuajimalpa_de_morelos",
    "cuauhtemoc", "gustavo_a_madero", "iztacalco", "iztapalapa", "magdalena_contreras", "la_magdalena_contreras",
    "miguel_hidalgo", "milpa_alta", "tlahuac", "tlalpan", "venustiano_carranza", "xochimilco",
    "santa_fe", "mixcoac", "doctores", "roma_norte", "condesa", "polanco", "san_angel",
  ],
  Coahuila: ["coah", "coahuila", "coahuila_mexico", "saltillo", "torreon", "monclova", "piedras_negras", "acuna", "rio_bravo_coah", "frontera", "nueva_rosita", "castanos", "colonia_cohauila", "monclova_coahuila_mexico", "monclova_coah"],
  Colima: ["col", "colima", "manzanillo", "tecoman", "comala", "villa_de_alvarez", "ciudad_de_villa_de_alvarez", "villa_de_alvarez_colima", "ciudad_de_villa_de_alvarez_col", "ciudad_de_villa_de_alvarez_colima", "armeria"],
  Durango: ["dgo", "durango", "gomez_palacio", "lerdo", "cuencame"],
  "Estado de México": [
    "edomex", "edo_mex", "edo_de_mexico", "estado_de_mexico", "state_of_mexico", "mex",
    // municipios
    "ecatepec", "ecatepec_de_morelos", "ecatepec_de_morelos_edomex", "nezahualcoyotl", "naucalpan", "naucalpan_de_juarez",
    "tlalnepantla", "tlalnepantla_de_baz", "toluca", "toluca_de_lerdo", "cuautitlan", "cuautitlan_izcalli",
    "texcoco", "texcoco_de_mora", "texcoco_edomex", "chimalhuacan", "metepec", "huixquilucan", "chalco",
    "ixtapaluca", "ecatepec_de_morelos_estado_de_mexico", "san_francisco_coacalco", "coacalco", "los_reyes_acaquilpan",
    "cuautitlan_izcalli_edomex", "cuautitlan_izcalli_estado_de_mexico", "zumpango", "zumpango_de_ocampo", "jocotitlan",
    "acolman", "tecamac", "tecamac_edomex", "villa_nicolas_romero", "villa_del_carbon", "huehuetoca", "atlautla",
    "chicoloapan", "san_vicente_chicoloapan", "san_miguel_el_alto", "santa_clara_via_morelos", "izcalli", "morelos_edomex",
    "tlalnepantla_de_zarate", "xico", "chalco_edomex", "atizapan_de_zaragoza", "lopez_mateos", "ciudad_lopez_mateos", "estado_de_mexico",
  ],
  Guanajuato: ["gto", "guanajuato", "celaya", "leon", "irapuato", "salamanca", "san_miguel_de_allende", "silao", "san_jose_iturbide", "acambaro", "apaseo_el_alto", "valle_de_santiago", "penjamo", "salamanca_gto", "guanajuato_capital", "guanajuato_gto", "leon_gto", "celaya_guanajuato", "san_miguel_de_allende_gto"],
  Guerrero: ["gro", "guerrero", "acapulco", "chilpancingo", "iguala", "zihuatanejo", "taxco", "tierra_colorada"],
  Hidalgo: ["hgo", "hidalgo", "pachuca", "tizayuca", "mineral_de_la_reforma", "tula_de_allende", "tulancingo", "actopan", "tolcayuca", "atitalaquia", "ixmiquilpan", "apan"],
  Jalisco: [
    "jal", "jalisco", "guadalajara", "zapopan", "tlaquepaque", "tlajomulco_de_zuniga", "tonala", "ameca",
    "puerto_vallarta", "lagos_de_moreno", "tepatitlan_de_morelos", "chapala", "tala", "arandas", "san_juan_de_los_lagos",
    "ocotlan", "cuquio", "ixtlahuacan_del_rio", "ixtlahuacan_de_los_membrillos", "san_miguel_el_alto_jal", "villa_hidalgo",
    "zapotlanejo", "acatlan_de_juarez", "el_arenal", "cocula", "atotonilco_el_alto", "bahia_de_banderas_jal",
    "guadalajara_jalisco", "zapopan_jalisco", "tonala_jalisco", "guadalajara_jal",
  ],
  Michoacán: ["mich", "michoacan", "morelia", "uruapan", "lazaro_cardenas", "zamora", "zitacuaro", "la_piedad", "apatzingan", "maravatio", "tingambato", "purepero_de_echaiz", "sahuayo_de_morelos", "tarimbaro", "purepero"],
  Morelos: ["mor", "morelos", "cuernavaca", "temixco", "jiutepec", "cuautla", "emiliano_zapata", "xochitepec", "yautepec", "zacatepec", "tlayacapan", "tepoztlan"],
  Nayarit: ["nay", "nayarit", "tepic", "bahia_de_banderas", "tepic_nayarit", "santiago_ixcuintla", "compostela"],
  "Nuevo León": [
    "nl", "n_l", "nuevo_leon", "nuevo_leon_mexico", "nuevo_leon_nl",
    "monterrey", "apodaca", "guadalupe", "san_nicolas_de_los_garza", "san_nicolas_de_los_gza", "san_pedro_garza_garcia",
    "garcia", "santa_catarina", "escobedo", "general_escobedo", "cadereyta_jimenez", "cadereyta", "santiago",
    "santa_catarina_nl", "linares", "montemorelos", "salinas_victoria", "ciudad_de_allende", "general_zuazua",
    "cienega_de_flores", "abasolo", "carmen", "juarez", "juarez_nl", "juarez_nuevo_leon", "guadalupe_nl",
    "monterrey_nuevo_leon", "monterrey_nuevo_leon_mexico", "monterrey_mitras", "mitras_poniente", "apodaca_nl",
    "san_nicolas_de_los_garza_nl", "san_pedro_garza_garcia_nl", "guadalupe_n_l", "apodaca_n_l", "san_nicolas_de_los_garza_n_l",
    "monterrey_n_l", "linares_nl", "linares_n_l", "garcia_nl", "general_escobedo_nl", "santiago_nl", "guadalupe_septien_nl",
    "santa_catarina_nl", "carmen_nl", "san_nicolas", "cadereyta_jimenez_nl", "heroica_matamoros_nl", "san_nicolas_de_los_gza_nl",
    "anahuac_san_patricio_escobedo_nuevo_leon", "mitras_poniente_nl", "general_escobedo_nl", "escobedo_nl", "salinas_victoria_nl",
  ],
  Oaxaca: ["oax", "oaxaca", "san_martin_tilcajete", "puerto_escondido", "huatulco", "san_pedro_martir"],
  Puebla: ["pue", "puebla", "puebla_pue", "san_andres_cholula", "huejotzingo", "atlixco", "tehuacan", "cholula", "san_andres_cholula_pue", "san_andres_cholula_puebla", "huejotzingo_pue", "san_martin_tilcajete_pue"],
  Querétaro: [
    "qro", "queretaro", "santiago_de_queretaro", "corregidora", "san_juan_del_rio", "juriquilla", "el_marques",
    "tequisquiapan", "huimilpan", "pedro_escobedo", "amealco", "la_canada", "colon_qro", "bernal_queretaro",
    "queretaro_santiago_de_queretaro", "guadalupe_septien", "santa_rosa_de_jauregui", "cadereyta_de_montes",
    "san_juan_del_rio_qro", "juriquilla_qro", "corregidora_qro", "queretaro_qro", "el_marques_qro", "huimilpan_qro",
    "pedro_escobedo_qro", "amealco_qro", "la_canada_qro", "colon_qro", "santa_rosa_de_jauregui_qro", "san_juan_del_rio_qro",
  ],
  "Quintana Roo": ["qroo", "quintana_roo", "cancun", "playa_del_carmen", "cozumel", "tulum", "chetumal", "isla_mujeres"],
  "San Luis Potosí": ["slp", "san_luis_potosi", "soledad_de_graciano_sanchez", "ciudad_valles", "matehuala", "rio_verde", "slp_capital", "ciudad_fernandez", "villa_de_reyes", "soledad_de_graciano_sanchez_slp", "villa_de_reyes_slp", "ciudad_fernandez_slp"],
  Sinaloa: ["sin", "sinaloa", "culiacan", "mazatlan", "los_mochis", "guasave", "navajoa"],
  Sonora: ["son", "sonora", "hermosillo", "ciudad_obregon", "nogales", "guaymas", "san_luis_rio_colorado", "navojoa"],
  Tabasco: ["tab", "tabasco", "villahermosa", "cardenas", "comalcalco", "paraiso"],
  Tamaulipas: ["tamps", "tampico", "ciudad_madero", "reynosa", "matamoros_tamps", "valle_hermoso", "nuevo_laredo", "ciudad_victoria", "ciudad_rio_bravo", "heroica_matamoros", "matamoros", "ciudad_madero_tamps", "valle_hermoso_tamps", "reynosa_tamps", "ciudad_rio_bravo_tamps", "heroica_matamoros_tamps", "matamoros_tamps", "tamps", "victoria", "ciudad_victoria_tamps"],
  Tlaxcala: ["tlax", "tlaxcala", "apizaco", "huamantla", "calpulalpan"],
  Veracruz: ["ver", "veracruz", "xalapa", "coatzacoalcos", "orizaba", "poza_rica", "cordoba", "cordoba_ver", "mendoza_ver", "veracruz_ver", "cuitlahuac", "tierra_blanca", "tempoal", "papantla", "altotonga"],
  Yucatán: ["yuc", "yucatan", "merida", "valladolid", "progreso", "tizimin", "motul"],
  Zacatecas: ["zac", "zacatecas", "fresnillo", "jerez", "guadalupe_zac", "villa_garcia", "villa_garcia_zac", "nochistlan", "rio_grande"],
};

// token -> canonical (build reverse index once, longest keys win by matching tokens not substrings)
const TOKEN_TO_STATE = new Map<string, MexicanState>();
for (const state of MEXICAN_STATES) {
  TOKEN_TO_STATE.set(norm(state), state);
}
for (const state of MEXICAN_STATES) {
  for (const alias of ALIASES[state]) {
    const key = norm(alias);
    if (key && !TOKEN_TO_STATE.has(key)) TOKEN_TO_STATE.set(key, state);
  }
}

// Aliases that are multi-token phrases: match against normalized string boundaries.
const PHRASE_ALIASES: { phrase: string; state: MexicanState }[] = [];
for (const state of MEXICAN_STATES) {
  for (const alias of ALIASES[state]) {
    const key = norm(alias);
    if (key.includes("_")) PHRASE_ALIASES.push({ phrase: key, state });
  }
  PHRASE_ALIASES.push({ phrase: norm(state), state });
}
PHRASE_ALIASES.sort((a, b) => b.phrase.length - a.phrase.length);

/** Infer canonical Mexican state from a location string, or null. */
export function inferMexicanState(location: string | null | undefined): MexicanState | null {
  if (!location) return null;
  const n = norm(location);
  if (!n) return null;

  // 1) explicit full-string match
  const direct = TOKEN_TO_STATE.get(n);
  if (direct) return direct;

  // 2) multi-token phrase match on token boundaries
  const padded = `_${n}_`;
  for (const { phrase, state } of PHRASE_ALIASES) {
    if (padded.includes(`_${phrase}_`)) return state;
  }

  // 3) single-token match anywhere (prefer trailing state suffix)
  const tokens = n.split("_");
  for (let i = tokens.length - 1; i >= 0; i--) {
    const hit = TOKEN_TO_STATE.get(tokens[i]);
    if (hit) return hit;
  }

  return null;
}

/** Distinct Mexican states represented in a list of locations. */
export function mexicanStatesCovered(locations: (string | null | undefined)[]): MexicanState[] {
  const set = new Set<MexicanState>();
  for (const loc of locations) {
    const s = inferMexicanState(loc);
    if (s) set.add(s);
  }
  return MEXICAN_STATES.filter((s) => set.has(s));
}
