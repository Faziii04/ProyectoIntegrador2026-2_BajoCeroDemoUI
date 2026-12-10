import { useEffect, useState } from 'react'
import { api } from '../api'
import { fecha } from '../formato'
import { Alerta, Boton, Campo, Cargando, Dato, Entrada, Estado, Icono, Seleccion, Tabla, Tarjeta } from '../ui'
import HistorialCliente from './HistorialCliente'
import TiendaCliente from './TiendaCliente'

export default function PortalCliente({ sesion, onSalir }) {
  const [tab, setTab] = useState('historial')

  return (
    <div className="portal">
      <header className="portal__cabecera">
        <div className="portal__marca">
          <div className="marca__icono" style={{ width: 34, height: 34, borderRadius: 10, fontSize: 16 }}>
            B
          </div>
          <div>
            <span className="marca__nombre">BajoCero</span>
            <span className="marca__detalle">Mi cuenta</span>
          </div>
        </div>

        <div className="fila">
          <span className="texto-pequeno">{sesion.nombre}</span>
          <Boton variante="fantasma" onClick={onSalir}>
            <Icono nombre="salir" tamano={16} />
            Salir
          </Boton>
        </div>
      </header>

      <nav className="portal__nav">
        <button type="button" className={`portal__tab ${tab === 'tienda' ? 'portal__tab--activa' : ''}`} onClick={() => setTab('tienda')}>Shop</button>
        <button
          type="button"
          className={`portal__tab ${tab === 'historial' ? 'portal__tab--activa' : ''}`}
          onClick={() => setTab('historial')}
        >
          Mi historial
        </button>
        <button
          type="button"
          className={`portal__tab ${tab === 'datos' ? 'portal__tab--activa' : ''}`}
          onClick={() => setTab('datos')}
        >
          Mis datos
        </button>
      </nav>

      <div className="portal__cuerpo">
        {tab === 'tienda' ? <TiendaCliente sesion={sesion} /> : tab === 'historial' ? (
          <div className="pila">
            <div className="pagina">
              <div>
                <h1 className="pagina__titulo">Mi historial</h1>
                <p className="pagina__desc">
                  Solo tú puedes ver esta información: compras, pedidos, pagos y estados.
                </p>
              </div>
            </div>
            <HistorialCliente propio sesion={sesion} />
          </div>
        ) : (
          <MisDatos sesion={sesion} />
        )}
      </div>
    </div>
  )
}

function MisDatos({ sesion }) {
  const [estado, setEstado] = useState({ cargando: true, cliente: null, direcciones: [], error: null })
  const [editando, setEditando] = useState(false)
  const [formCli, setFormCli] = useState({})
  const [dirForm, setDirForm] = useState({ alias: '', direccion: '', referencias: '', latitud: '-17.39', longitud: '-66.15', contactoRecepcion: '', telefonoRecepcion: '' })
  const [aviso, setAviso] = useState('')
  const [refresco, setRefresco] = useState(0)

  useEffect(() => {
    let vivo = true
    Promise.all([
      api.cliente(sesion.id, sesion),
      api.ejecutar('GET', `/api/clientes/${sesion.id}/direcciones`, undefined, sesion).catch(() => []),
    ])
      .then(([cliente, direcciones]) => {
        if (vivo) {
          setEstado({ cargando: false, cliente, direcciones: Array.isArray(direcciones) ? direcciones : [], error: null })
          setFormCli({ razonSocial: cliente.razonSocial ?? '', telefono: cliente.telefono ?? '', correo: cliente.correo ?? '', preferidoCanal: cliente.preferidoCanal ?? 'correo' })
        }
      })
      .catch((fallo) => { if (vivo) setEstado({ cargando: false, cliente: null, direcciones: [], error: fallo.message }) })
    return () => { vivo = false }
  }, [sesion, refresco])

  if (estado.cargando) return <Cargando texto="Cargando tus datos…" />
  if (estado.error) return <Alerta tono="error">{estado.error}</Alerta>

  const cliente = estado.cliente

  async function guardarPerfil(e) {
    e.preventDefault(); setAviso('')
    try {
      await api.ejecutar('PUT', `/api/clientes/${sesion.id}`, {
        razonSocial: formCli.razonSocial, ci: cliente.ci, nit: cliente.nit,
        telefono: formCli.telefono || null, correo: formCli.correo || null,
        preferidoCanal: formCli.preferidoCanal, estado: cliente.estado,
      }, sesion)
      setEditando(false); setAviso('Datos actualizados.'); setRefresco((n) => n + 1)
    } catch (err) { setAviso(err.message) }
  }

  async function agregarDireccion(e) {
    e.preventDefault(); setAviso('')
    try {
      await api.ejecutar('POST', `/api/clientes/${sesion.id}/direcciones`, {
        ...dirForm, latitud: Number(dirForm.latitud), longitud: Number(dirForm.longitud),
      }, sesion)
      setDirForm({ alias: '', direccion: '', referencias: '', latitud: '-17.39', longitud: '-66.15', contactoRecepcion: '', telefonoRecepcion: '' })
      setAviso('Dirección guardada.'); setRefresco((n) => n + 1)
    } catch (err) { setAviso(err.message) }
  }

  return (
    <div className="pila">
      <div className="pagina">
        <div>
          <h1 className="pagina__titulo">Mis datos</h1>
          <p className="pagina__desc">Información de tu cuenta de cliente y direcciones de entrega.</p>
        </div>
        <div className="pagina__acciones">
          <Boton variante="secundario" onClick={() => setEditando((v) => !v)}>{editando ? 'Cancelar' : 'Editar datos'}</Boton>
        </div>
      </div>

      {aviso && <Alerta tono="info">{aviso}</Alerta>}

      <Tarjeta
        titulo={cliente.razonSocial}
        descripcion={`Cliente ${cliente.tipo}`}
        acciones={<Estado valor={cliente.estado} />}
      >
        {editando ? (
          <form className="form-grid form-grid--2" onSubmit={guardarPerfil}>
            <Campo etiqueta="Nombre / Razón social" requerido><Entrada value={formCli.razonSocial} onChange={(e) => setFormCli({ ...formCli, razonSocial: e.target.value })} required /></Campo>
            <Campo etiqueta="Teléfono"><Entrada value={formCli.telefono} onChange={(e) => setFormCli({ ...formCli, telefono: e.target.value })} /></Campo>
            <Campo etiqueta="Correo"><Entrada value={formCli.correo} onChange={(e) => setFormCli({ ...formCli, correo: e.target.value })} /></Campo>
            <Campo etiqueta="Canal preferido"><Seleccion value={formCli.preferidoCanal} onChange={(e) => setFormCli({ ...formCli, preferidoCanal: e.target.value })}><option value="correo">correo</option><option value="whatsapp">whatsapp</option><option value="telefono">telefono</option></Seleccion></Campo>
            <div><Boton tipo="submit" variante="primario">Guardar cambios</Boton></div>
          </form>
        ) : (
          <div className="datos">
            <Dato etiqueta="Usuario" valor={<span className="mono">{cliente.nombreUsuario}</span>} />
            <Dato etiqueta="Identificación" valor={cliente.ci ?? cliente.nit} />
            <Dato etiqueta="Correo" valor={cliente.correo} />
            <Dato etiqueta="Teléfono" valor={cliente.telefono} />
            <Dato etiqueta="Canal preferido" valor={cliente.preferidoCanal} />
            <Dato etiqueta="Cliente desde" valor={fecha(cliente.fechaRegistro)} />
          </div>
        )}
      </Tarjeta>

      <Tarjeta titulo="Mis direcciones" descripcion="Puedes usarlas al hacer pedidos a domicilio.">
        {estado.direcciones.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <Tabla columnas={['ID', 'Alias', 'Dirección', 'Contacto', 'Teléfono']}>
              {estado.direcciones.map((d) => (
                <tr key={d.direccionId}><td className="mono">#{d.direccionId}</td><td>{d.alias ?? '—'}</td><td>{d.direccion}</td><td>{d.contactoRecepcion}</td><td>{d.telefonoRecepcion}</td></tr>
              ))}
            </Tabla>
          </div>
        )}
        <form className="form-grid form-grid--3" onSubmit={agregarDireccion}>
          <Campo etiqueta="Alias"><Entrada value={dirForm.alias} onChange={(e) => setDirForm({ ...dirForm, alias: e.target.value })} placeholder="Casa" /></Campo>
          <Campo etiqueta="Dirección" requerido><Entrada value={dirForm.direccion} onChange={(e) => setDirForm({ ...dirForm, direccion: e.target.value })} required /></Campo>
          <Campo etiqueta="Contacto" requerido><Entrada value={dirForm.contactoRecepcion} onChange={(e) => setDirForm({ ...dirForm, contactoRecepcion: e.target.value })} required /></Campo>
          <Campo etiqueta="Teléfono" requerido><Entrada value={dirForm.telefonoRecepcion} onChange={(e) => setDirForm({ ...dirForm, telefonoRecepcion: e.target.value })} required /></Campo>
          <Campo etiqueta="Latitud"><Entrada type="number" step="any" value={dirForm.latitud} onChange={(e) => setDirForm({ ...dirForm, latitud: e.target.value })} /></Campo>
          <Campo etiqueta="Longitud"><Entrada type="number" step="any" value={dirForm.longitud} onChange={(e) => setDirForm({ ...dirForm, longitud: e.target.value })} /></Campo>
          <div><Boton tipo="submit" variante="primario">Guardar dirección</Boton></div>
        </form>
      </Tarjeta>
    </div>
  )
}
