const diaEnMilisegundos = 24 * 60 * 60 * 1000;

export function calcularMulta(prestamoId, fechaLimite, fechaDevolucion) {
  const diasMora = Math.floor(
    Math.max(0, fechaDevolucion.getTime() - fechaLimite.getTime()) / diaEnMilisegundos
  );
  return { prestamoId, diasMora, valor: diasMora * 1000 };
}
