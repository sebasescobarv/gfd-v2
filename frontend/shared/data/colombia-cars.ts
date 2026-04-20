// Autoridades Ambientales (CARs) por departamento — Colombia
// Fuente: ANLA / MADS — lista oficial de Corporaciones Autónomas Regionales

export const CARS_POR_DEPARTAMENTO: Record<string, string[]> = {
  Amazonas: ["Corpoamazonia"],
  Antioquia: [
    "Corantioquia",
    "Cornare",
    "Corpourabá",
    "AMVA - Área Metropolitana del Valle de Aburrá",
  ],
  Arauca: ["Corporinoquia"],
  Atlántico: ["CRA - Corporación Autónoma Regional del Atlántico"],
  Bolívar: [
    "Cardique - Corporación del Canal del Dique",
    "CSB - Corporación Sur de Bolívar",
  ],
  Boyacá: ["Corpoboyacá"],
  Caldas: ["Corpocaldas"],
  Caquetá: ["Corpoamazonia"],
  Casanare: ["Corporinoquia"],
  Cauca: ["CRC - Corporación Autónoma Regional del Cauca"],
  Cesar: ["Corpocesar"],
  Chocó: ["Codechocó"],
  Córdoba: ["CVS - Corporación Autónoma Regional de los Valles del Sinú y del San Jorge"],
  Cundinamarca: [
    "CAR - Corporación Autónoma Regional de Cundinamarca",
    "SDA - Secretaría Distrital de Ambiente (Bogotá D.C.)",
  ],
  Guainía: ["CDA - Corporación para el Desarrollo Sostenible del Norte y el Oriente Amazónico"],
  Guaviare: ["CDA - Corporación para el Desarrollo Sostenible del Norte y el Oriente Amazónico"],
  Huila: ["CAM - Corporación Autónoma Regional del Alto Magdalena"],
  "La Guajira": ["Corpoguajira"],
  Magdalena: ["Corpamag - Corporación Autónoma Regional del Magdalena"],
  Meta: ["Cormacarena - Corporación para el Desarrollo Sostenible del Área de Manejo Especial La Macarena"],
  Nariño: ["Corponariño"],
  "Norte de Santander": [
    "Corponor - Corporación Autónoma Regional de la Frontera Nororiental",
    "CDMB - Corporación Autónoma Regional para la Defensa de la Meseta de Bucaramanga",
  ],
  Putumayo: ["Corpoamazonia"],
  Quindío: ["CRQ - Corporación Autónoma Regional del Quindío"],
  Risaralda: ["CARDER - Corporación Autónoma Regional de Risaralda"],
  "San Andrés y Providencia": ["Coralina - Corporación para el Desarrollo Sostenible del Archipiélago de San Andrés, Providencia y Santa Catalina"],
  Santander: [
    "CDMB - Corporación Autónoma Regional para la Defensa de la Meseta de Bucaramanga",
    "CAS - Corporación Autónoma Regional de Santander",
  ],
  Sucre: ["Carsucre - Corporación Autónoma Regional de Sucre"],
  Tolima: ["Cortolima - Corporación Autónoma Regional del Tolima"],
  "Valle del Cauca": [
    "CVC - Corporación Autónoma Regional del Valle del Cauca",
    "DAGMA - Departamento Administrativo de Gestión del Medio Ambiente (Cali)",
  ],
  Vaupés: ["CDA - Corporación para el Desarrollo Sostenible del Norte y el Oriente Amazónico"],
  Vichada: ["Corporinoquia"],
};

export const TODAS_LAS_CARS: string[] = Array.from(
  new Set(Object.values(CARS_POR_DEPARTAMENTO).flat())
).sort();
