'use client';

import { useEffect, useState } from 'react';

/**
 * `true` una vez que React hidrató el componente. Los botones de envío de
 * los formularios de acceso se deshabilitan hasta entonces: así no hay un
 * envío nativo (GET con los datos en la URL) antes de que el manejador
 * de React esté listo.
 */
export function useHidratado() {
  const [hidratado, setHidratado] = useState(false);
  useEffect(() => setHidratado(true), []);
  return hidratado;
}
