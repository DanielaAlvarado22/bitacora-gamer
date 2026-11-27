// Los colores de cada tema están en temas.css; aquí solo el nombre y las muestras para elegir.
export const TEMAS = [
  { id: 'pink', nombre: 'Rosa y menta', muestra: ['#d4537e', '#1d9e75'] },
  { id: 'red', nombre: 'Escarlata', muestra: ['#c0392b', '#ba7517'] },
  { id: 'purple', nombre: 'Púrpura', muestra: ['#534ab7', '#378add'] },
  { id: 'blue', nombre: 'Océano', muestra: ['#185fa5', '#1d9e75'] },
  { id: 'green', nombre: 'Bosque', muestra: ['#3b6d11', '#ba7517'] },
] as const

export const temaValido = (id: string | undefined) => (TEMAS.some((t) => t.id === id) ? id! : 'pink')

export function aplicarTema(id: string | undefined) {
  document.documentElement.dataset.tema = temaValido(id)
}
