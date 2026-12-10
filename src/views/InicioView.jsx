import { useEffect, useState } from 'react'
import { api } from '../api'
import { fecha } from '../formato'
import { puede } from '../session'
import { Alerta, Boton, Etiqueta, Icono, Stat, Tarjeta, Tabla, Vacio } from '../ui'

const ACCESOS = [
  {
    id: 'clientes',
    titulo: 'Registrar o buscar clientes',
    detalle: 'Altas particulares y empresas, con validación de CI/NIT.',
    icono: 'clientes',
    permiso: 'clientes.leer',
    rf: 'RF28',
  },
  {
    id: 'historial',
    titulo: 'Consultar historial',
    detalle: 'Compras, pedidos, pagos y estados de cada cliente.',
    icono: 'historial',
    permiso: 'clientes.historial.leer',
    rf: 'RF30',
  },
  {
    id: 'empleados',
    titulo: 'Gestionar empleados',
    detalle: 'Altas con roles y desactivación de cuentas.',
    icono: 'empleados',
    permiso: 'empleados.leer',
    rf: 'RF01 · RF03',
  },
  {
    id: 'roles',
    titulo: 'Roles y permisos',
    detalle: 'Qué puede hacer cada rol y desde cuándo.',
    icono: 'roles',
    permiso: 'roles.leer',
    rf: 'RF02',
  },
  { id: 'inventario', titulo: 'Inventario y producción', detalle: 'Compras, recetas, lotes y movimientos.', icono: 'inventario', permiso: 'inventario.leer', rf: 'RF08–RF27' },
  { id: 'ventas', titulo: 'Ventas y pagos', detalle: 'Ventas, cobros, promociones y activos retornables.', icono: 'ventas', permiso: 'ventas.leer', rf: 'RF31–RF44' },
  { id: 'reparto', titulo: 'Pedidos y reparto', detalle: 'Tienda web, reservas, flota y seguimiento.', icono: 'reparto', permiso: 'pedidos.gestionar', rf: 'RF45–RF76' },
  { id: 'reportes', titulo: 'Reportes e indicadores', detalle: 'Reportes operativos, alertas y exportación.', icono: 'reportes', permiso: 'reportes.leer', rf: 'RF77–RF90' },
]

export default function InicioView({ sesion, onNavegar }) {
  const [estado, setEstado] = useState({ cargando: true })
  const [salud, setSalud] = useState({ estado: 'cargando' })
  const [busqueda, setBusqueda] = useState('')
  const [resultados, setResultados] = useState(null)
  const [buscando, setBuscando] = useState(false)

  useEffect(() => {
    let vivo = true

    Promise.allSettled([
      api.clientes({ pagina: 1, tamano: 5 }, sesion),
      api.empleados({ pagina: 1, tamano: 5 }, sesion),
      api.roles(sesion),
      api.permisos(sesion),
      api.ejecutar('GET', '/api/panel', undefined, sesion),
      api.salud(),
    ]).then(([clientes, empleados, roles, permisos, panel, saludApi]) => {
      if (!vivo) return

      setEstado({
        cargando: false,
        clientes: clientes.status === 'fulfilled' ? clientes.value : null,
        empleados: empleados.status === 'fulfilled' ? empleados.value : null,
        roles: roles.status === 'fulfilled' ? roles.value : null,
        permisos: permisos.status === 'fulfilled' ? permisos.value : null,
        panel: panel.status === 'fulfilled' ? panel.value : null,
      })
      setSalud(
        saludApi.status === 'fulfilled'
          ? { estado: 'ok', datos: saludApi.value }
          : { estado: 'error' },
      )
    })

    return () => {
      vivo = false
    }
  }, [sesion])

  const accesos = ACCESOS.filter((acceso) => puede(sesion, acceso.permiso))
  const clientes = estado.clientes?.items ?? []
  const empleados = estado.empleados?.items ?? []

  async function buscarGlobal(evento) {
    evento.preventDefault()
    if (busqueda.trim().length < 2) return
    setBuscando(true)
    try {
      const data = await api.ejecutar('GET', `/api/busqueda?texto=${encodeURIComponent(busqueda.trim())}`, undefined, sesion)
      setResultados(data)
    } catch {
      setResultados({ total: 0, resultados: [] })
    } finally {
      setBuscando(false)
    }
  }

  return (
    <div className="pila">
      <div className="pagina">
        <div>
          <h1 className="pagina__titulo">Hola, {sesion.nombre.split(' ')[0]}</h1>
          <p className="pagina__desc">
            Este es el panel del personal. Desde aquí se atienden clientes, se gestionan
            empleados y se controlan los permisos de cada rol.
          </p>
        </div>
        <div className="pagina__acciones">
          {salud.estado === 'cargando' && <Etiqueta tono="neutro">Verificando API…</Etiqueta>}
          {salud.estado === 'ok' && (
            <Etiqueta tono="ok">API conectada · {salud.datos.baseDatos}</Etiqueta>
          )}
          {salud.estado === 'error' && <Etiqueta tono="mal">API sin conexión</Etiqueta>}
        </div>
      </div>

      <div className="rejilla rejilla--4">
        <Stat
          etiqueta="Clientes"
          valor={estado.clientes ? estado.clientes.paginacion.total : '—'}
          detalle="registrados en el sistema"
        />
        <Stat
          etiqueta="Empleados"
          valor={estado.empleados ? estado.empleados.paginacion.total : '—'}
          detalle="cuentas de personal"
        />
        <Stat etiqueta="Roles" valor={estado.roles ? estado.roles.length : '—'} detalle="activos e inactivos" />
        <Stat
          etiqueta="Permisos"
          valor={estado.permisos ? estado.permisos.length : '—'}
          detalle="en el catálogo"
        />
      </div>

      {estado.panel && <div className="rejilla rejilla--4">
        <Stat etiqueta="Ventas hoy" valor={estado.panel.ventasConfirmadas ?? 0} detalle={`importe ${estado.panel.importeVentas ?? 0}`} />
        <Stat etiqueta="Pedidos pendientes" valor={estado.panel.pedidosPendientes ?? 0} detalle={`${estado.panel.entregasEnCurso ?? 0} entregas en curso`} />
        <Stat etiqueta="Cuentas por cobrar" valor={estado.panel.cuentasPorCobrar ?? 0} detalle={`${estado.panel.reembolsosPendientes ?? 0} reembolsos pendientes`} />
        <Stat etiqueta="Alertas activas" valor={estado.panel.alertasActivas ?? 0} detalle="requieren seguimiento" />
      </div>}

      <Tarjeta titulo="Búsqueda rápida" descripcion="Busca clientes, productos, ventas y pedidos según tus permisos.">
        <form className="fila fila--wrap" onSubmit={buscarGlobal}>
          <input className="entrada" style={{ maxWidth: 340 }} placeholder="Escribe al menos 2 caracteres…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          <Boton tipo="submit" variante="secundario" cargando={buscando}><Icono nombre="buscar" tamano={15} />Buscar</Boton>
        </form>
        {resultados && (
          <div style={{ marginTop: 12 }}>
            {resultados.resultados?.length ? (
              <Tabla columnas={['Tipo', 'ID', 'Título', 'Detalle']}>
                {resultados.resultados.map((r, i) => (
                  <tr key={`${r.tipo}-${r.id}-${i}`}><td><Etiqueta tono="info">{r.tipo}</Etiqueta></td><td className="mono">#{r.id}</td><td>{r.titulo}</td><td className="celda-suave">{r.detalle ?? '—'}</td></tr>
                ))}
              </Tabla>
            ) : <p className="texto-pequeno texto-suave" style={{ marginTop: 8 }}>Sin coincidencias.</p>}
          </div>
        )}
      </Tarjeta>

      <div className="rejilla rejilla--2">
        <Tarjeta titulo="Accesos rápidos" descripcion="Las tareas que más va a usar el personal.">
          <div className="pila pila--chica">
            {accesos.map((acceso) => (
              <button
                key={acceso.id}
                type="button"
                className="rol-item"
                onClick={() => onNavegar(acceso.id)}
              >
                <span className="fila">
                  <Icono nombre={acceso.icono} tamano={18} />
                  <span>
                    <span className="rol-item__nombre">{acceso.titulo}</span>
                    <span className="rol-item__detalle">{acceso.detalle}</span>
                  </span>
                </span>
                <span className="fila">
                  <span className="nav__rf">{acceso.rf}</span>
                  <Icono nombre="chevron" tamano={16} />
                </span>
              </button>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Tu sesión" descripcion="Autenticación mediante token JWT (con respaldo por header).">
          <div className="pila pila--chica">
            <div className="dato">
              <span className="dato__etiqueta">Usuario</span>
              <span className="dato__valor mono">{sesion.usuario}</span>
            </div>
            <div className="dato">
              <span className="dato__etiqueta">Roles</span>
              <span className="dato__valor">
                {sesion.roles.length > 0
                  ? sesion.roles.map((rol) => (
                      <Etiqueta key={rol} tono="info">
                        {rol}
                      </Etiqueta>
                    ))
                  : 'Sin roles vigentes'}
              </span>
            </div>
            <div className="dato">
              <span className="dato__etiqueta">Autenticación</span>
              <span className="dato__valor mono">{sesion.token ? `Bearer ${sesion.token.slice(0, 18)}…` : `X-Empleado-Id: ${sesion.id}`}</span>
            </div>
            <div className="dato">
              <span className="dato__etiqueta">Permisos</span>
              <span className="dato__valor texto-pequeno">{sesion.permisos.join(', ') || '—'}</span>
            </div>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Últimos clientes"
        descripcion="Altas recientes (primeros 5 registros)."
        acciones={
          puede(sesion, 'clientes.leer') && (
            <Boton variante="secundario" onClick={() => onNavegar('clientes')}>
              Ver todos
            </Boton>
          )
        }
      >
        {estado.cargando ? (
          <p className="texto-suave texto-pequeno">Cargando…</p>
        ) : clientes.length === 0 ? (
          <Vacio titulo="Todavía no hay clientes" detalle="Registra el primero desde la pestaña Clientes." />
        ) : (
          <Tabla columnas={['Cliente', 'Tipo', 'Identificación', 'Contacto', 'Registrado']}>
            {clientes.map((cliente) => (
              <tr key={cliente.clienteId}>
                <td>
                  <div className="celda-principal">{cliente.razonSocial}</div>
                  <div className="celda-suave">{cliente.nombreUsuario ?? 'sin cuenta'}</div>
                </td>
                <td>
                  <Etiqueta tono={cliente.tipo === 'empresa' ? 'info' : 'neutro'}>{cliente.tipo}</Etiqueta>
                </td>
                <td className="mono">{cliente.ci ?? cliente.nit ?? '—'}</td>
                <td className="celda-suave">{cliente.correo ?? cliente.telefono ?? '—'}</td>
                <td className="celda-suave">{fecha(cliente.fechaRegistro)}</td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>

      <Tarjeta titulo="Equipo" descripcion="Empleados con su estado actual.">
        {estado.cargando ? (
          <p className="texto-suave texto-pequeno">Cargando…</p>
        ) : empleados.length === 0 ? (
          <Alerta tono="info">Tu rol no permite ver empleados o todavía no hay registros.</Alerta>
        ) : (
          <Tabla columnas={['Empleado', 'Usuario', 'Roles vigentes', 'Estado']}>
            {empleados.map((empleado) => (
              <tr key={empleado.empleadoId}>
                <td>
                  <div className="celda-principal">
                    {empleado.nombres} {empleado.apellidos}
                  </div>
                  <div className="celda-suave mono">{empleado.ci}</div>
                </td>
                <td className="mono">{empleado.nombreUsuario}</td>
                <td>
                  {empleado.rolesVigentes.length > 0
                    ? empleado.rolesVigentes.map((rol) => (
                        <Etiqueta key={rol} tono="info">
                          {rol}
                        </Etiqueta>
                      ))
                    : '—'}
                </td>
                <td>
                  <Etiqueta tono={empleado.estado === 'activo' ? 'ok' : 'off'}>
                    {empleado.estado}
                  </Etiqueta>
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>
    </div>
  )
}
