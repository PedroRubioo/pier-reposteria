import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Pestanas, { PanelPestana, type OpcionPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import GestionQuejas from '../../Empleado/paginas/GestionQuejas';
import GestionReembolsos from '../../Empleado/paginas/GestionReembolsos';
import GestionResenas from '../../Empleado/paginas/GestionResenas';
import BandejaMensajes from '../componentes/atencion/BandejaMensajes';
import ReportesContenido from '../componentes/atencion/ReportesContenido';
import { useMensajesContacto } from '../componentes/atencion/useMensajesContacto';

type Seccion = 'mensajes' | 'reembolsos' | 'quejas' | 'resenas' | 'reportes';

const SECCIONES: readonly Seccion[] = ['mensajes', 'reembolsos', 'quejas', 'resenas', 'reportes'];
const ID_PESTANAS = 'atencion-clientes';

// Atención a clientes (contrato §3): una sola página con pestañas en ?tab=
// (el Resumen enlaza directo a /direccion/atencion?tab=reembolsos, etc.).
// Reembolsos, quejas y reseñas son las mismas páginas del personal, sin su
// propio título; Mensajes es la bandeja del formulario de contacto y
// Reportes, lo que los clientes reportan desde la app (reseñas y comentarios).
const AtencionClientes = () => {
  const [seccion, cambiarSeccion] = usePestanaUrl(SECCIONES, 'mensajes');
  const bandeja = useMensajesContacto();

  const pestanas: OpcionPestana<Seccion>[] = [
    { valor: 'mensajes', etiqueta: 'Mensajes', contador: bandeja.sinLeer },
    { valor: 'reembolsos', etiqueta: 'Reembolsos' },
    { valor: 'quejas', etiqueta: 'Quejas' },
    { valor: 'resenas', etiqueta: 'Reseñas' },
    { valor: 'reportes', etiqueta: 'Reportes' },
  ];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Atención a clientes"
        subtitulo="Mensajes de contacto, reembolsos, quejas, reseñas y lo que tus clientes reportan."
      />

      <Pestanas
        pestanas={pestanas}
        valor={seccion}
        alCambiar={cambiarSeccion}
        etiqueta="Secciones de atención a clientes"
        idBase={ID_PESTANAS}
      />

      <PanelPestana idBase={ID_PESTANAS} valor={seccion}>
        {seccion === 'mensajes' && (
          <BandejaMensajes
            mensajes={bandeja.mensajes}
            cargando={bandeja.cargando}
            error={bandeja.error}
            onReintentar={bandeja.recargar}
            onMarcarLeido={bandeja.marcarLeido}
            onResponder={bandeja.responder}
          />
        )}
        {seccion === 'reembolsos' && <GestionReembolsos incrustada />}
        {seccion === 'quejas' && <GestionQuejas incrustada />}
        {seccion === 'resenas' && <GestionResenas incrustada />}
        {seccion === 'reportes' && <ReportesContenido />}
      </PanelPestana>
    </div>
  );
};

export default AtencionClientes;
