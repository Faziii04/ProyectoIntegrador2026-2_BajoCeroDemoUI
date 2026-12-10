import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Alerta, Boton, Cargando, Tabla, Tarjeta } from '../ui'

export default function TiendaCliente({ sesion }) {
  const [productos, setProductos] = useState([])
  const [direcciones, setDirecciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [cantidades, setCantidades] = useState({})
  const [modalidad, setModalidad] = useState('retiro')
  const [direccionId, setDireccionId] = useState('')
  const [cotizacion, setCotizacion] = useState(null)
  const [pedido, setPedido] = useState(null)
  const [seguimiento, setSeguimiento] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const lineas = useMemo(() => Object.entries(cantidades).filter(([, cantidad]) => Number(cantidad) > 0).map(([formatoId, cantidadPaquetes]) => ({ formatoId: Number(formatoId), cantidadPaquetes: Number(cantidadPaquetes) })), [cantidades])

  useEffect(() => {
    let vivo = true
    Promise.all([
      api.ejecutar('GET', '/api/pedidos/catalogo?disponibles=true', undefined, sesion),
      api.ejecutar('GET', `/api/clientes/${sesion.id}/direcciones`, undefined, sesion).catch(() => []),
    ])
      .then(([data, dirs]) => {
        if (!vivo) return
        setProductos(Array.isArray(data) ? data : data?.items ?? [])
        const listaDirs = Array.isArray(dirs) ? dirs : []
        setDirecciones(listaDirs)
        if (listaDirs.length) setDireccionId(String(listaDirs[0].direccionId))
      })
      .catch((e) => { if (vivo) setError(e.message) })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [sesion])

  async function cotizar() {
    setOcupado(true); setError(''); setCotizacion(null); setPedido(null)
    try {
      const data = await api.ejecutar('POST', '/api/pedidos/cotizar', { modalidad, direccionId: direccionId ? Number(direccionId) : null, lineas }, sesion)
      setCotizacion(data)
    } catch (e) { setError(e.message) } finally { setOcupado(false) }
  }

  async function crearPedido() {
    setOcupado(true); setError('')
    try {
      const created = await api.ejecutar('POST', '/api/pedidos', { modalidad, direccionId: direccionId ? Number(direccionId) : null, lineas }, sesion)
      setPedido(created)
    } catch (e) { setError(e.message) } finally { setOcupado(false) }
  }

  async function confirmarPedido() {
    const id = pedido?.pedidoClienteId
    if (!id) return
    setOcupado(true); setError('')
    try { setPedido(await api.ejecutar('POST', `/api/pedidos/${id}/confirmar`, { promocionIds: [] }, sesion)) }
    catch (e) { setError(e.message) } finally { setOcupado(false) }
  }

  async function verSeguimiento() {
    if (!pedido?.pedidoClienteId) return
    setOcupado(true); setError('')
    try { setSeguimiento(await api.ejecutar('GET', `/api/pedidos/${pedido.pedidoClienteId}/seguimiento`, undefined, sesion)) }
    catch (e) { setError(e.message) } finally { setOcupado(false) }
  }

  async function cancelarPedido() {
    if (!pedido?.pedidoClienteId) return
    setOcupado(true); setError('')
    try { setPedido(await api.ejecutar('POST', `/api/pedidos/${pedido.pedidoClienteId}/cancelar`, { motivo: 'Cancelado por el cliente' }, sesion)) }
    catch (e) { setError(e.message) } finally { setOcupado(false) }
  }

  if (cargando) return <Cargando texto="Loading the web catalog…" />
  return (
    <div className="pila">
      <div className="pagina"><div><h1 className="pagina__titulo">Shop</h1><p className="pagina__desc">Browse available products, prepare an order, review the quote, then confirm to reserve stock.</p></div></div>
      {error && <Alerta tono="error">{error}</Alerta>}
      <Tarjeta titulo="Available catalog" descripcion="Prices, formats, stock and current promotions come from the API.">
        {productos.length === 0 ? <p className="texto-suave texto-pequeno">No available products were returned.</p> : <div className="shop-grid">{productos.map((product) => <article className="shop-card" key={product.productoId}>
          {product.imagenUrl && <img className="shop-card__image" src={product.imagenUrl} alt={product.nombre} />}
          <div className="pila pila--chica"><div><strong>{product.nombre}</strong><p className="texto-suave texto-pequeno">{product.descripcion || product.presentacion}</p></div>
            {(product.formatos ?? []).map((format) => <label className="shop-format" key={format.formatoId}><span>{format.nombre} · {format.precio} · stock {format.disponible}</span><input className="entrada shop-format__qty" type="number" min="0" max={format.disponible} value={cantidades[format.formatoId] ?? 0} onChange={(event) => setCantidades((state) => ({ ...state, [format.formatoId]: event.target.value }))} /></label>)}
            {product.promociones?.length > 0 && <span className="etiqueta etiqueta--ok">Promotion available</span>}
          </div>
        </article>)}</div>}
      </Tarjeta>
      <Tarjeta titulo="Your order" descripcion={`${lineas.length} selected formats`}>
        <div className="form-grid form-grid--3">
          <label className="campo"><span className="campo__etiqueta">Delivery method</span><select className="entrada" value={modalidad} onChange={(event) => setModalidad(event.target.value)}><option value="retiro">Store pickup</option><option value="domicilio">Home delivery</option></select></label>
          {modalidad === 'domicilio' && (
            <label className="campo">
              <span className="campo__etiqueta">Saved address</span>
              {direcciones.length > 0 ? (
                <select className="entrada" value={direccionId} onChange={(event) => setDireccionId(event.target.value)}>
                  {direcciones.map((d) => <option key={d.direccionId} value={d.direccionId}>#{d.direccionId} · {d.alias || d.direccion}</option>)}
                </select>
              ) : (
                <input className="entrada" type="number" min="1" value={direccionId} onChange={(event) => setDireccionId(event.target.value)} placeholder="Address ID (add one in Mis datos)" />
              )}
            </label>
          )}
          <div className="form-acciones"><Boton variante="secundario" onClick={cotizar} disabled={ocupado || lineas.length === 0}>Get quote</Boton><Boton variante="primario" onClick={crearPedido} disabled={ocupado || lineas.length === 0}>Create draft</Boton></div>
        </div>
        {cotizacion && <div className="order-review">
          <h3>Order summary</h3>
          <Tabla columnas={['Producto', 'Formato', 'Cantidad', 'Unit price', 'Line total']}>
            {(cotizacion.lineas ?? []).map((line) => <tr key={line.formatoId}><td>{line.producto}</td><td>{line.formato}</td><td>{line.cantidadPaquetes}</td><td>{line.precioUnitario}</td><td>{line.importe}</td></tr>)}
          </Tabla>
          <div className="order-review__totals"><span>Subtotal <b>{cotizacion.subtotal}</b></span><span>Discount <b>{cotizacion.descuento}</b></span><span>Shipping <b>{cotizacion.costoEnvio}</b></span><strong>Total <b>{cotizacion.total}</b></strong><span>Delivery <b>{cotizacion.modalidad === 'retiro' ? 'Store pickup' : 'Home delivery'}</b></span></div>
        </div>}
        {pedido?.pedidoClienteId && (
          <div className="fila fila--wrap" style={{ marginTop: 14 }}>
            <span>Order #{pedido.pedidoClienteId}</span>
            <Boton variante="exito" onClick={confirmarPedido} disabled={ocupado}>Confirm and reserve stock</Boton>
            <Boton variante="secundario" onClick={verSeguimiento} disabled={ocupado}>Track order</Boton>
            <Boton variante="peligro" onClick={cancelarPedido} disabled={ocupado}>Cancel order</Boton>
          </div>
        )}
        {seguimiento && <pre className="mono texto-pequeno" style={{ marginTop: 10 }}>{JSON.stringify(seguimiento, null, 2)}</pre>}
        {pedido && <div className="order-review"><div className="fila fila--entre"><h3>Order #{pedido.pedidoClienteId}</h3><span className="etiqueta etiqueta--info">{pedido.estado?.replaceAll('_', ' ')}</span></div><p className="texto-suave texto-pequeno">{pedido.lineas?.length ?? 0} product lines · Total {pedido.total}</p><p className="texto-suave texto-pequeno">{pedido.direccion ?? (pedido.modalidad === 'retiro' ? 'Store pickup' : 'Home delivery')}</p></div>}
      </Tarjeta>
    </div>
  )
}
