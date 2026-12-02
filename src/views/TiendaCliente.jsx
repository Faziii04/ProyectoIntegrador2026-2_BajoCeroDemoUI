import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Alerta, Boton, Cargando, Tarjeta } from '../ui'

export default function TiendaCliente({ sesion }) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [cantidades, setCantidades] = useState({})
  const [modalidad, setModalidad] = useState('retiro')
  const [direccionId, setDireccionId] = useState('')
  const [cotizacion, setCotizacion] = useState(null)
  const [pedido, setPedido] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const lineas = useMemo(() => Object.entries(cantidades).filter(([, cantidad]) => Number(cantidad) > 0).map(([formatoId, cantidadPaquetes]) => ({ formatoId: Number(formatoId), cantidadPaquetes: Number(cantidadPaquetes) })), [cantidades])

  useEffect(() => {
    let vivo = true
    api.ejecutar('GET', '/api/pedidos/catalogo?disponibles=true', undefined, sesion)
      .then((data) => { if (vivo) setProductos(Array.isArray(data) ? data : data?.items ?? []) })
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
          {modalidad === 'domicilio' && <label className="campo"><span className="campo__etiqueta">Saved address ID</span><input className="entrada" type="number" min="1" value={direccionId} onChange={(event) => setDireccionId(event.target.value)} placeholder="Address ID" /><span className="campo__ayuda">Use an active address ID already registered to your account.</span></label>}
          <div className="form-acciones"><Boton variante="secundario" onClick={cotizar} disabled={ocupado || lineas.length === 0}>Get quote</Boton><Boton variante="primario" onClick={crearPedido} disabled={ocupado || lineas.length === 0}>Create draft</Boton></div>
        </div>
        {cotizacion && <pre className="api-workspace__response" style={{ marginTop: 14 }}>{JSON.stringify(cotizacion, null, 2)}</pre>}
        {pedido?.pedidoClienteId && <div className="fila" style={{ marginTop: 14 }}><span>Draft order #{pedido.pedidoClienteId}</span><Boton variante="exito" onClick={confirmarPedido} disabled={ocupado}>Confirm and reserve stock</Boton></div>}
        {pedido && <pre className="api-workspace__response" style={{ marginTop: 14 }}>{JSON.stringify(pedido, null, 2)}</pre>}
      </Tarjeta>
    </div>
  )
}
