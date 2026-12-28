import { lazy } from "react";

// Como React.lazy, pero si el módulo ya está cargado se pinta en el acto, sin
// pasar por "cargando". Hace falta para las páginas que llegan ya pintadas.
export function diferida(cargar) {
  let Lista = null;
  const recordar = () => cargar().then((m) => ((Lista = m.default), m));
  const Perezosa = lazy(recordar);
  function Diferida(props) {
    return Lista ? <Lista {...props} /> : <Perezosa {...props} />;
  }
  Diferida.precargar = recordar;
  return Diferida;
}
