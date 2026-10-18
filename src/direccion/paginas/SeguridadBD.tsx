import { useState } from 'react';
import { ClipboardList, Play } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import type { CifraKpi } from '../../components/admin/FranjaKpi';
import Insignia from '../../components/admin/Insignia';
import Pestanas, { PanelPestana } from '../../components/admin/Pestanas';
import type { OpcionPestana } from '../../components/admin/Pestanas';
import Segmentado from '../../components/admin/Segmentado';
import type { OpcionSegmentado } from '../../components/admin/Segmentado';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import { clasesTabla } from '../../components/admin/clasesTabla';
import ErrorConsulta from '../componentes/sistema/ErrorConsulta';
import { esObjeto, listaDe, mensajeDe, pedirJson, useConsulta } from '../componentes/sistema/consultaSistema';
import type { Cuerpo } from '../componentes/sistema/consultaSistema';

// Dirección → Sistema → Seguridad BD (/direccion/seguridad-bd). Entregable
// escolar: tres roles de PostgreSQL (consulta, operación y administrador) con
// permisos GRANT/REVOKE de mínimo privilegio y una prueba de acceso con
// has_table_privilege(), que no ejecuta nada sobre los datos. Los roles son
// de DEMOSTRACIÓN: la tienda se conecta con una sola cuenta y lo que puede
// hacer cada persona lo decide la aplicación (Usuarios y roles).

type Pestana = 'roles' | 'permisos' | 'prueba' | 'historial';
const PESTANAS_VALIDAS: readonly Pestana[] = ['roles', 'permisos', 'prueba', 'historial'];

type RolBd = 'rol_consulta' | 'rol_operacion' | 'rol_admin';
type FiltroRol = RolBd | 'todos';
type Operacion = 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE';

const ROLES: Record<RolBd, { nombre: string; equivale: string }> = {
  rol_consulta: { nombre: 'Consulta', equivale: 'Cliente' },
  rol_operacion: { nombre: 'Operación', equivale: 'Empleado' },
  rol_admin: { nombre: 'Administrador', equivale: 'Gerencia y Dirección' },
};
const ROLES_BD = Object.keys(ROLES) as RolBd[];
const esRolBd = (valor: string): valor is RolBd => ROLES_BD.some((rol) => rol === valor);
const nombreRol = (rol: string): string => (esRolBd(rol) ? ROLES[rol].nombre : rol);

const OPERACIONES: Record<Operacion, string> = { SELECT: 'leer', INSERT: 'agregar', UPDATE: 'modificar', DELETE: 'borrar' };
const OPERACIONES_BD = Object.keys(OPERACIONES) as Operacion[];

const FILTROS: readonly OpcionSegmentado<FiltroRol>[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  ...ROLES_BD.map((rol) => ({ valor: rol, etiqueta: ROLES[rol].nombre })),
];

/** Atajos que solo llenan el formulario; el resultado siempre lo da el servidor */
const SUGERIDAS: readonly { rol: RolBd; operacion: Operacion; tabla: string; texto: string }[] = [
  { rol: 'rol_consulta', operacion: 'SELECT', tabla: 'tblproductos', texto: 'Un cliente lee productos' },
  { rol: 'rol_consulta', operacion: 'INSERT', tabla: 'tblproductos', texto: 'Un cliente intenta agregar un producto' },
  { rol: 'rol_operacion', operacion: 'UPDATE', tabla: 'tblpedidos', texto: 'Un empleado modifica un pedido' },
  { rol: 'rol_operacion', operacion: 'DELETE', tabla: 'tblpedidos', texto: 'Un empleado intenta borrar un pedido' },
  { rol: 'rol_operacion', operacion: 'SELECT', tabla: 'tblauditoria', texto: 'Un empleado intenta leer la bitácora' },
  { rol: 'rol_admin', operacion: 'DELETE', tabla: 'tblauditoria', texto: 'Un administrador borra en la bitácora' },
];

interface Resumen {
  roles_creados: number;
  permisos_asignados: number;
  esquemas: string[];
  tablas_por_esquema: { esquema: string; total: string }[];
  pruebas_realizadas: number;
}

interface Rol {
  nombre: string;
  puede_login: boolean;
  crear_bd: boolean;
  crear_roles: boolean;
  limite_conexiones: number;
}

interface Permiso {
  rol: string;
  esquema: string;
  tabla: string;
  permisos: string;
}

interface EsquemaPermiso {
  esquema: string;
  rol: string;
  uso: boolean;
  crear: boolean;
}

interface Prueba {
  id: number;
  rol: string;
  operacion: string;
  tabla: string;
  resultado: string;
  ejecutado_por: string | null;
  created_at: string;
}

interface ResultadoPrueba {
  rol: RolBd;
  operacion: Operacion;
  tabla: string;
  permitido: boolean;
}

const leerResumen = (cuerpo: Cuerpo): Resumen | null => {
  const r = cuerpo.resumen;
  if (!esObjeto(r)) return null;
  return {
    roles_creados: Number(r.roles_creados) || 0,
    permisos_asignados: Number(r.permisos_asignados) || 0,
    esquemas: Array.isArray(r.esquemas) ? r.esquemas.map(String) : [],
    tablas_por_esquema: listaDe<{ esquema: string; total: string }>(r, 'tablas_por_esquema'),
    pruebas_realizadas: Number(r.pruebas_realizadas) || 0,
  };
};
const leerRoles = (cuerpo: Cuerpo) => listaDe<Rol>(cuerpo, 'roles');
const leerPermisos = (cuerpo: Cuerpo) => listaDe<Permiso>(cuerpo, 'permisos');
const leerEsquemas = (cuerpo: Cuerpo) => listaDe<EsquemaPermiso>(cuerpo, 'esquemas');
const leerHistorial = (cuerpo: Cuerpo) => listaDe<Prueba>(cuerpo, 'historial');
const leerTablas = (cuerpo: Cuerpo) => listaDe<{ nombre: string }>(cuerpo, 'tablas').map((t) => t.nombre);

const NUMERO = new Intl.NumberFormat('es-MX');
const FECHA = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' });

const SiNo = ({ valor }: { valor: boolean }) => <Insignia tono={valor ? 'positivo' : 'neutro'}>{valor ? 'Sí' : 'No'}</Insignia>;

const CLASE_CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/20';

export default function SeguridadBD() {
  const [pestana, setPestana] = usePestanaUrl(PESTANAS_VALIDAS, 'roles');
  const resumen = useConsulta('/api/seguridad-bd/resumen', leerResumen);
  const roles = useConsulta('/api/seguridad-bd/roles', leerRoles);
  const permisos = useConsulta('/api/seguridad-bd/permisos', leerPermisos);
  const esquemas = useConsulta('/api/seguridad-bd/esquemas', leerEsquemas);
  const historial = useConsulta('/api/seguridad-bd/historial', leerHistorial);
  const tablas = useConsulta('/api/backups/tablas', leerTablas);

  const [filtro, setFiltro] = useState<FiltroRol>('todos');

  const [rol, setRol] = useState<RolBd>('rol_consulta');
  const [operacion, setOperacion] = useState<Operacion>('SELECT');
  const [tabla, setTabla] = useState('tblproductos');
  const [probando, setProbando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoPrueba | null>(null);
  const [errorPrueba, setErrorPrueba] = useState<string | null>(null);

  // La lista cuenta los registros tabla por tabla y tarda: mientras llega se
  // puede probar con la tabla elegida (el servidor revisa que exista)
  const listaTablas = tablas.datos && tablas.datos.length > 0 ? tablas.datos : [tabla];
  const tablaElegida = listaTablas.includes(tabla) ? tabla : listaTablas[0];

  const probar = async () => {
    if (!tablaElegida) return;
    setProbando(true);
    setResultado(null);
    setErrorPrueba(null);
    try {
      const cuerpo = await pedirJson('/api/seguridad-bd/probar-acceso', {
        method: 'POST',
        body: JSON.stringify({ rol, operacion, tabla: tablaElegida }),
      });
      const respuesta = esObjeto(cuerpo.resultado) ? cuerpo.resultado : {};
      setResultado({ rol, operacion, tabla: `core.${tablaElegida}`, permitido: respuesta.permitido === true });
      historial.recargar();
      resumen.recargar();
    } catch (error) {
      setErrorPrueba(mensajeDe(error));
    } finally {
      setProbando(false);
    }
  };

  const cifras: CifraKpi[] = resumen.datos
    ? [
        { etiqueta: 'Roles de demostración', valor: NUMERO.format(resumen.datos.roles_creados) },
        { etiqueta: 'Permisos asignados', valor: NUMERO.format(resumen.datos.permisos_asignados) },
        { etiqueta: 'Esquemas', valor: NUMERO.format(resumen.datos.esquemas.length), nota: resumen.datos.esquemas.join(', ') },
        { etiqueta: 'Pruebas registradas', valor: NUMERO.format(resumen.datos.pruebas_realizadas) },
      ]
    : [];

  const pestanas: readonly OpcionPestana<Pestana>[] = [
    { valor: 'roles', etiqueta: 'Roles' },
    { valor: 'permisos', etiqueta: 'Permisos' },
    { valor: 'prueba', etiqueta: 'Probar acceso' },
    { valor: 'historial', etiqueta: 'Historial de pruebas' },
  ];

  const permisosVisibles = (permisos.datos ?? []).filter((p) => filtro === 'todos' || p.rol === filtro);
  const esquemasVisibles = (esquemas.datos ?? []).filter((e) => filtro === 'todos' || e.rol === filtro);
  const porEsquema: Record<string, Permiso[]> = {};
  for (const permiso of permisosVisibles) {
    if (!porEsquema[permiso.esquema]) porEsquema[permiso.esquema] = [];
    porEsquema[permiso.esquema].push(permiso);
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Seguridad de la base de datos"
        subtitulo="Roles de PostgreSQL, sus permisos y pruebas de acceso."
      />

      <Aviso tono="info" titulo="Estos roles son de demostración">
        Muestran el principio de mínimo privilegio para el proyecto escolar. La tienda no los usa: el servidor se conecta a la
        base con una sola cuenta, y lo que puede hacer cada persona lo decide la aplicación en Usuarios y roles.
      </Aviso>

      <ErrorConsulta titulo="No se pudo cargar el resumen" consulta={resumen} />
      {(resumen.datos || resumen.cargando) && (
        <FranjaKpi cifras={cifras} cargando={resumen.cargando && !resumen.datos} celdasCargando={4} etiqueta="Resumen de seguridad" />
      )}

      <div>
        <Pestanas pestanas={pestanas} valor={pestana} alCambiar={setPestana} etiqueta="Secciones de seguridad" idBase="seguridad-bd" />
        <PanelPestana idBase="seguridad-bd" valor={pestana} className="space-y-6 pt-6">
          {pestana === 'roles' && (
            <>
              <section aria-labelledby="titulo-roles" className="space-y-3">
                <h2 id="titulo-roles" className="text-[15px] font-semibold text-stone-900">
                  Roles
                </h2>
                <ErrorConsulta titulo="No se pudieron cargar los roles" consulta={roles} />
                {roles.datos && roles.datos.length === 0 && (
                  <div className="tarjeta-admin">
                    <EstadoVacio titulo="No hay roles de demostración" descripcion="La base no tiene los roles rol_consulta, rol_operacion ni rol_admin." />
                  </div>
                )}
                {roles.cargando && !roles.datos && <p className="text-sm text-stone-500">Cargando roles…</p>}
                {roles.datos && roles.datos.length > 0 && (
                  <div className={clasesTabla.contenedor}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Rol</th>
                          <th scope="col" className={clasesTabla.th}>Equivale a</th>
                          <th scope="col" className={clasesTabla.th}>Inicia sesión</th>
                          <th scope="col" className={clasesTabla.th}>Crea bases</th>
                          <th scope="col" className={clasesTabla.th}>Crea roles</th>
                          <th scope="col" className={clasesTabla.thNumero}>Conexiones máx.</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {roles.datos.map((r) => (
                          <tr key={r.nombre} className={clasesTabla.fila}>
                            <td className={clasesTabla.tdPrincipal}>
                              {nombreRol(r.nombre)}
                              <span className="block font-mono text-xs font-normal text-stone-500">{r.nombre}</span>
                            </td>
                            <td className={clasesTabla.td}>{esRolBd(r.nombre) ? ROLES[r.nombre].equivale : '—'}</td>
                            <td className={clasesTabla.td}><SiNo valor={r.puede_login} /></td>
                            <td className={clasesTabla.td}><SiNo valor={r.crear_bd} /></td>
                            <td className={clasesTabla.td}><SiNo valor={r.crear_roles} /></td>
                            <td className={clasesTabla.tdNumero}>
                              {r.limite_conexiones === -1 ? 'Sin límite' : NUMERO.format(r.limite_conexiones)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {resumen.datos && resumen.datos.tablas_por_esquema.length > 0 && (
                <section aria-labelledby="titulo-esquemas" className="space-y-3">
                  <h2 id="titulo-esquemas" className="text-[15px] font-semibold text-stone-900">
                    Esquemas
                  </h2>
                  <div className={`${clasesTabla.contenedor} max-w-md`}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Esquema</th>
                          <th scope="col" className={clasesTabla.thNumero}>Tablas</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {resumen.datos.tablas_por_esquema.map((e) => (
                          <tr key={e.esquema} className={clasesTabla.fila}>
                            <td className={`${clasesTabla.tdPrincipal} font-mono`}>{e.esquema}</td>
                            <td className={clasesTabla.tdNumero}>{e.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section aria-labelledby="titulo-conexiones" className="tarjeta-admin space-y-2 p-5">
                <h2 id="titulo-conexiones" className="text-[15px] font-semibold text-stone-900">
                  Cómo se conecta la base
                </h2>
                <p className="text-sm text-stone-700">
                  En producción, la base vive en Neon (PostgreSQL en la nube) y solo acepta conexiones cifradas
                  (<span className="font-mono text-xs">sslmode=require</span>) por su punto de acceso con pool de conexiones.
                </p>
                <p className="text-sm text-stone-700">
                  Para desarrollo y pruebas se usa una copia local de PostgreSQL administrada con pgAdmin 4
                  (<span className="font-mono text-xs">localhost:5432</span>), sin cifrado.
                </p>
              </section>
            </>
          )}

          {pestana === 'permisos' && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Segmentado opciones={FILTROS} valor={filtro} alCambiar={setFiltro} etiqueta="Filtrar permisos por rol" />
                <Boton
                  variante="secundario"
                  onClick={() => {
                    permisos.recargar();
                    esquemas.recargar();
                  }}
                  cargando={permisos.cargando || esquemas.cargando}
                >
                  Actualizar
                </Boton>
              </div>

              <ErrorConsulta titulo="No se pudieron cargar los permisos de los esquemas" consulta={esquemas} />
              {esquemasVisibles.length > 0 && (
                <section aria-labelledby="titulo-acceso-esquemas" className="space-y-3">
                  <h2 id="titulo-acceso-esquemas" className="text-[15px] font-semibold text-stone-900">
                    Acceso a esquemas
                  </h2>
                  <div className={clasesTabla.contenedor}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Esquema</th>
                          <th scope="col" className={clasesTabla.th}>Rol</th>
                          <th scope="col" className={clasesTabla.th}>Usar (USAGE)</th>
                          <th scope="col" className={clasesTabla.th}>Crear (CREATE)</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {esquemasVisibles.map((e) => (
                          <tr key={`${e.esquema}-${e.rol}`} className={clasesTabla.fila}>
                            <td className={`${clasesTabla.tdPrincipal} font-mono`}>{e.esquema}</td>
                            <td className={clasesTabla.td}>{nombreRol(e.rol)}</td>
                            <td className={clasesTabla.td}><SiNo valor={e.uso} /></td>
                            <td className={clasesTabla.td}><SiNo valor={e.crear} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <ErrorConsulta titulo="No se pudieron cargar los permisos de las tablas" consulta={permisos} />
              {(permisos.cargando || esquemas.cargando) && !permisos.datos && <p className="text-sm text-stone-500">Cargando permisos…</p>}
              {permisos.datos && permisosVisibles.length === 0 && (
                <div className="tarjeta-admin">
                  <EstadoVacio titulo="Sin permisos de tablas para este rol" />
                </div>
              )}
              {Object.entries(porEsquema).map(([esquema, lista]) => (
                <section key={esquema} aria-label={`Permisos en el esquema ${esquema}`} className="space-y-3">
                  <h2 className="text-[15px] font-semibold text-stone-900">
                    Tablas del esquema <span className="font-mono">{esquema}</span>{' '}
                    <span className="text-sm font-normal text-stone-500">({NUMERO.format(lista.length)})</span>
                  </h2>
                  <div className={`${clasesTabla.contenedor} max-h-[26rem] overflow-y-auto`}>
                    <table className={clasesTabla.tabla}>
                      <thead className={`${clasesTabla.cabecera} sticky top-0`}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Tabla</th>
                          <th scope="col" className={clasesTabla.th}>Rol</th>
                          <th scope="col" className={clasesTabla.th}>Permisos</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {lista.map((p) => (
                          <tr key={`${p.tabla}-${p.rol}`} className={clasesTabla.fila}>
                            <td className={`${clasesTabla.tdPrincipal} font-mono text-xs`}>{p.tabla}</td>
                            <td className={clasesTabla.td}>{nombreRol(p.rol)}</td>
                            <td className={clasesTabla.td}>
                              <div className="flex flex-wrap gap-1">
                                {p.permisos.split(', ').map((permiso) => (
                                  <Insignia key={permiso}>{permiso}</Insignia>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </>
          )}

          {pestana === 'prueba' && (
            <section aria-labelledby="titulo-prueba" className="tarjeta-admin space-y-5 p-5">
              <div>
                <h2 id="titulo-prueba" className="text-[15px] font-semibold text-stone-900">
                  Probar un acceso
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Pregunta a PostgreSQL si un rol puede hacer una operación en una tabla (con{' '}
                  <span className="font-mono text-xs">has_table_privilege</span>). No toca ningún dato.
                </p>
              </div>

              <ErrorConsulta titulo="No se pudo cargar la lista de tablas" consulta={tablas} />

              <div className="grid gap-4 md:grid-cols-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700">Rol</span>
                  <select value={rol} onChange={(e) => setRol(e.target.value as RolBd)} className={CLASE_CAMPO}>
                    {ROLES_BD.map((r) => (
                      <option key={r} value={r}>
                        {ROLES[r].nombre} ({r})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700">Operación</span>
                  <select value={operacion} onChange={(e) => setOperacion(e.target.value as Operacion)} className={CLASE_CAMPO}>
                    {OPERACIONES_BD.map((op) => (
                      <option key={op} value={op}>
                        {OPERACIONES[op].charAt(0).toUpperCase() + OPERACIONES[op].slice(1)} ({op})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700">Tabla (esquema core)</span>
                  <select value={tablaElegida} onChange={(e) => setTabla(e.target.value)} className={CLASE_CAMPO}>
                    {listaTablas.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex justify-end">
                <Boton icono={Play} onClick={() => void probar()} cargando={probando}>
                  Probar acceso
                </Boton>
              </div>

              {errorPrueba && (
                <Aviso tono="error" titulo="No se pudo hacer la prueba">
                  {errorPrueba}
                </Aviso>
              )}
              {resultado && (
                <Aviso tono={resultado.permitido ? 'exito' : 'aviso'} titulo={resultado.permitido ? 'Acceso permitido' : 'Acceso denegado'}>
                  El rol {ROLES[resultado.rol].nombre} (<span className="font-mono text-xs">{resultado.rol}</span>){' '}
                  {resultado.permitido ? 'sí' : 'no'} puede {OPERACIONES[resultado.operacion]} ({resultado.operacion}) en{' '}
                  <span className="font-mono text-xs">{resultado.tabla}</span>.
                </Aviso>
              )}

              <div className="border-t border-stone-100 pt-4">
                <h3 className="mb-3 text-sm font-semibold text-stone-900">Pruebas sugeridas</h3>
                <div className="grid gap-2 md:grid-cols-2">
                  {SUGERIDAS.map((s) => (
                    <button
                      key={`${s.rol}-${s.operacion}-${s.tabla}`}
                      type="button"
                      onClick={() => {
                        setRol(s.rol);
                        setOperacion(s.operacion);
                        setTabla(s.tabla);
                        setResultado(null);
                      }}
                      className="rounded-lg border border-stone-200 px-3 py-2 text-left transition-colors hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
                    >
                      <span className="block text-sm text-stone-800">{s.texto}</span>
                      <span className="block font-mono text-xs text-stone-500">
                        {s.rol} · {s.operacion} · core.{s.tabla}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {pestana === 'historial' && (
            <section aria-labelledby="titulo-historial" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="titulo-historial" className="text-[15px] font-semibold text-stone-900">
                  Últimas 20 pruebas
                </h2>
                <Boton variante="secundario" onClick={historial.recargar} cargando={historial.cargando}>
                  Actualizar
                </Boton>
              </div>
              <ErrorConsulta titulo="No se pudo cargar el historial" consulta={historial} />
              {historial.cargando && !historial.datos && <p className="text-sm text-stone-500">Cargando historial…</p>}
              {historial.datos && historial.datos.length === 0 && (
                <div className="tarjeta-admin">
                  <EstadoVacio
                    icono={ClipboardList}
                    titulo="Aún no hay pruebas registradas"
                    descripcion="Cada prueba de la pestaña «Probar acceso» queda anotada aquí."
                  />
                </div>
              )}
              {historial.datos && historial.datos.length > 0 && (
                <div className={clasesTabla.contenedor}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.th}>Fecha</th>
                        <th scope="col" className={clasesTabla.th}>Rol</th>
                        <th scope="col" className={clasesTabla.th}>Operación</th>
                        <th scope="col" className={clasesTabla.th}>Tabla</th>
                        <th scope="col" className={clasesTabla.th}>Resultado</th>
                        <th scope="col" className={clasesTabla.th}>Hecha por</th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {historial.datos.map((h) => (
                        <tr key={h.id} className={clasesTabla.fila}>
                          <td className={`${clasesTabla.td} whitespace-nowrap`}>{FECHA.format(new Date(h.created_at))}</td>
                          <td className={clasesTabla.td}>{nombreRol(h.rol)}</td>
                          <td className={`${clasesTabla.td} font-mono text-xs`}>{h.operacion}</td>
                          <td className={`${clasesTabla.td} font-mono text-xs`}>{h.tabla}</td>
                          <td className={clasesTabla.td}>
                            <Insignia tono={h.resultado === 'PERMITIDO' ? 'positivo' : 'aviso'}>
                              {h.resultado === 'PERMITIDO' ? 'Permitido' : 'Denegado'}
                            </Insignia>
                          </td>
                          <td className={`${clasesTabla.td} text-stone-500`}>{h.ejecutado_por || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </PanelPestana>
      </div>
    </div>
  );
}
