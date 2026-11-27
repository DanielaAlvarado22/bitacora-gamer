// Personaliza aquí tu bitácora.
export const config = {
  titulo: 'Bitácora gamer',
  nombre: 'Daniela',
  iniciales: 'DA',
  juegoActual: 'Pokémon Escarlata',
  estados: [
    { id: 'feliz', texto: 'feliz', icono: 'ti-mood-smile' },
    { id: 'emocion', texto: 'con emoción', icono: 'ti-mood-happy' },
    { id: 'orgullo', texto: 'con orgullo', icono: 'ti-trophy' },
    { id: 'nostalgia', texto: 'con nostalgia', icono: 'ti-mood-heart' },
    { id: 'calma', texto: 'en calma', icono: 'ti-leaf' },
    { id: 'sueno', texto: 'con sueño', icono: 'ti-zzz' },
    { id: 'frustracion', texto: 'con frustración', icono: 'ti-mood-angry' },
  ],
}

export const estadoPorId = (id: string) => config.estados.find((e) => e.id === id) ?? config.estados[0]
