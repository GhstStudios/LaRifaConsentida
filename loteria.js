/**
 * Baraja de Lotería Mexicana — 54 cartas
 * Imágenes: assets/cartas/ (origen: Miguel-Arturo-Madrigal-Escoto/Loteria-Mexicana en GitHub)
 */
const LOTERIA_MEXICANA = [
  { id: 1, nombre: "El Gallo" },
  { id: 2, nombre: "El Diablito" },
  { id: 3, nombre: "La Dama" },
  { id: 4, nombre: "El Catrín" },
  { id: 5, nombre: "El Paraguas" },
  { id: 6, nombre: "La Sirena" },
  { id: 7, nombre: "La Escalera" },
  { id: 8, nombre: "La Botella" },
  { id: 9, nombre: "El Barril" },
  { id: 10, nombre: "El Árbol" },
  { id: 11, nombre: "El Melón" },
  { id: 12, nombre: "El Valiente" },
  { id: 13, nombre: "El Gorrito" },
  { id: 14, nombre: "La Muerte" },
  { id: 15, nombre: "La Pera" },
  { id: 16, nombre: "La Bandera" },
  { id: 17, nombre: "El Bandolón" },
  { id: 18, nombre: "El Violoncello" },
  { id: 19, nombre: "La Garza" },
  { id: 20, nombre: "El Pájaro" },
  { id: 21, nombre: "La Mano" },
  { id: 22, nombre: "La Bota" },
  { id: 23, nombre: "La Luna" },
  { id: 24, nombre: "El Cotorro" },
  { id: 25, nombre: "El Borracho" },
  { id: 26, nombre: "El Negrito" },
  { id: 27, nombre: "El Corazón" },
  { id: 28, nombre: "La Sandía" },
  { id: 29, nombre: "El Tambor" },
  { id: 30, nombre: "El Camarón" },
  { id: 31, nombre: "Las Jaras" },
  { id: 32, nombre: "El Músico" },
  { id: 33, nombre: "La Araña" },
  { id: 34, nombre: "El Soldado" },
  { id: 35, nombre: "La Estrella" },
  { id: 36, nombre: "El Cazo" },
  { id: 37, nombre: "El Mundo" },
  { id: 38, nombre: "El Apache" },
  { id: 39, nombre: "El Nopal" },
  { id: 40, nombre: "El Alacrán" },
  { id: 41, nombre: "La Rosa" },
  { id: 42, nombre: "La Calavera" },
  { id: 43, nombre: "La Campana" },
  { id: 44, nombre: "El Cantarito" },
  { id: 45, nombre: "El Venado" },
  { id: 46, nombre: "El Sol" },
  { id: 47, nombre: "La Corona" },
  { id: 48, nombre: "La Chalupa" },
  { id: 49, nombre: "El Pino" },
  { id: 50, nombre: "El Pescado" },
  { id: 51, nombre: "La Palma" },
  { id: 52, nombre: "La Maceta" },
  { id: 53, nombre: "El Arpa" },
  { id: 54, nombre: "La Rana" },
];

function getCartaById(id) {
  return LOTERIA_MEXICANA.find((c) => c.id === id);
}

/** Ruta local de la ilustración (estilo lotería tradicional) */
const CARTAS_IMAGEN_VERSION = "2";

function getCartaImagenUrl(id) {
  return `assets/cartas/${id}.png?v=${CARTAS_IMAGEN_VERSION}`;
}
