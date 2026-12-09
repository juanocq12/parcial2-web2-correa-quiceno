const BASE = process.env.MULTAS_URL ?? 'http://localhost:4002';

export async function calcularMulta({ prestamoId, fechaLimite, fechaDevolucion }) {
  const respuesta = await fetch(`${BASE}/multas/calcular`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-token-interno': process.env.TOKEN_INTERNO ?? '',
    },
    body: JSON.stringify({ prestamoId, fechaLimite, fechaDevolucion }),
    signal: AbortSignal.timeout(3000),
  });
  if (!respuesta.ok) throw new Error(`multas respondió ${respuesta.status}`);
  return respuesta.json();
}
