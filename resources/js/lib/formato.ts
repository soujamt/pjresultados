/** Cifras con el separador de miles de Perú: 3,047. */
export const formatoNumero = new Intl.NumberFormat('es-PE');

/** Con un decimal a lo más, y sin el «.0» sobrante: 1.5, 2. */
export const formatoDecimal = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
