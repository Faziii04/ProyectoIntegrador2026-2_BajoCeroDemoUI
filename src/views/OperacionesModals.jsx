import { useEffect, useState } from 'react'
import { api } from '../api'
import { puede } from '../session'
import { Alerta, Boton, Campo, Cargando, Entrada, Estado, Modal, Seleccion, Tabla } from '../ui'

function Field({ type, options, value, onChange }) {
  if (type === 'textarea') {
    return <textarea className="entrada entrada--area" value={value} onChange={(e) => onChange(e.target.value)} />
  }
  if (type === 'select') {
    return (
      <Seleccion value={value || options?.[0] || ''} onChange={(e) => onChange(e.target.value)}>
        {options?.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </Seleccion>
    )
  }
  if (type === 'bool') {
    return (
      <Seleccion value={value === '' || value === undefined ? 'false' : String(value)} onChange={(e) => onChange(e.target.value)}>
        <option value="false">No</option>
        <option value="true">Sí</option>
      </Seleccion>
    )
  }
  return (
    <Entrada
      type={type === 'number' || type === 'date' ? type : 'text'}
      step={type === 'number' ? 'any' : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function construirPayload(campos, values) {
  const payload = {}
  for (const [key, , type] of campos) {
    const raw = values[key]
    if (raw === undefined || raw === '') continue
    if (type === 'number') payload[key] = Number(raw)
    else if (type === 'bool') payload[key] = raw === true || raw === 'true'
    else if (key.endsWith('Ids') || key === 'telefonos') {
      payload[key] = String(raw).split(',').map((s) => s.trim()).filter(Boolean).map((s) => (key.endsWith('Ids') ? Number(s) : s))
    } else if (key === 'lineas') {
      payload.lineas = String(raw).split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
        const p = line.split(',').map((x) => Number(x.trim()))
        return { insumoId: p[0], cantidad: p[1], costoUnitario: p[2] }
      })
    } else if (key === 'ventaLineas') {
      payload.lineas = String(raw).split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
        const [loteId, formatoId, almacenamientoId, cantidadPaquetes, precioUnitario, descuentoLinea] = line.split(',').map((x) => Number(x.trim()))
        return { loteId, formatoId, almacenamientoId, cantidadPaquetes, precioUnitario: precioUnitario || null, descuentoLinea: descuentoLinea || 0 }
      })
    } else {
      payload[key] = raw
    }
  }
  return payload
}

function valoresIniciales(config) {
  const init = {}
  for (const [key, , type, options] of config?.campos ?? []) {
    const def = config.inicial?.[key]
    if (def !== undefined && def !== null) init[key] = Array.isArray(def) ? def.join(', ') : String(def)
    else if (type === 'select' && options?.length) init[key] = options[0]
    else if (type === 'bool') init[key] = 'false'
    else init[key] = ''
  }
  return init
}

function FormModalInner({ config, sesion, onCerrar, onGuardado }) {
  const [values, setValues] = useState(() => valoresIniciales(config))
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      const body = config.armarBody ? config.armarBody(values) : construirPayload(config.campos, values)
      await api.ejecutar(config.metodo ?? 'POST', config.ruta, body, sesion)
      onGuardado(config.mensajeExito ?? `${config.titulo} guardado correctamente.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Modal
      abierto
      titulo={config.titulo}
      descripcion={config.descripcion ?? 'Completa los datos para continuar.'}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton onClick={onCerrar}>Cancelar</Boton>
          <Boton variante="primario" tipo="submit" form="op-form-modal" cargando={ocupado}>Guardar</Boton>
        </>
      }
    >
      {error && <div style={{ marginBottom: 12 }}><Alerta tono="error">{error}</Alerta></div>}
      <form id="op-form-modal" className="form-grid form-grid--2" onSubmit={enviar}>
        {(config.campos ?? []).map(([key, label, type, options]) => (
          <Campo key={key} etiqueta={label}>
            <Field type={type} options={options} value={values[key] ?? ''} onChange={(v) => setValues((s) => ({ ...s, [key]: v }))} />
          </Campo>
        ))}
      </form>
    </Modal>
  )
}

export function FormModal({ config, sesion, onCerrar, onGuardado }) {
  if (!config) return null
  return <FormModalInner key={`${config.titulo}-${config.ruta}`} config={config} sesion={sesion} onCerrar={onCerrar} onGuardado={onGuardado} />
}

export function FormatosModal({ producto, sesion, onCerrar, onActualizado }) {
  const [formatos, setFormatos] = useState([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [editId, setEditId] = useState(null)
  const [tick, setTick] = useState(0)
  const [form, setForm] = useState({ nombre: '', unidadesPorPaquete: '', pesoPaquete: '', precioPaquete: '', estado: 'activo' })

  useEffect(() => {
    if (!producto) return
    let vivo = true
    api.ejecutar('GET', `/api/productos/${producto.productoId}/formatos`, undefined, sesion)
      .then((data) => { if (vivo) { setFormatos(Array.isArray(data) ? data : data?.items ?? []); setError(''); setCargando(false) } })
      .catch((e) => { if (vivo) { setError(e.message); setCargando(false) } })
    return () => { vivo = false }
  }, [producto, sesion, tick])

  async function guardar(e) {
    e.preventDefault(); setError('')
    const body = {
      nombre: form.nombre,
      unidadesPorPaquete: Number(form.unidadesPorPaquete),
      pesoPaquete: form.pesoPaquete ? Number(form.pesoPaquete) : null,
      precioPaquete: form.precioPaquete ? Number(form.precioPaquete) : null,
      ...(editId ? { estado: form.estado } : {}),
    }
    try {
      const ruta = editId ? `/api/productos/${producto.productoId}/formatos/${editId}` : `/api/productos/${producto.productoId}/formatos`
      await api.ejecutar(editId ? 'PUT' : 'POST', ruta, body, sesion)
      setEditId(null); setForm({ nombre: '', unidadesPorPaquete: '', pesoPaquete: '', precioPaquete: '', estado: 'activo' })
      setTick((t) => t + 1); onActualizado()
    } catch (err) { setError(err.message) }
  }

  return (
    <Modal abierto={!!producto} ancho="lg" titulo={`Formatos · ${producto?.nombre}`} onCerrar={onCerrar}>
      {error && <Alerta tono="error">{error}</Alerta>}
      {cargando ? <Cargando /> : (
        <div className="pila">
          <Tabla columnas={['Formato', 'Unidades', 'Peso', 'Precio', 'Disponible', 'Estado', '']}>
            {formatos.map((f) => (
              <tr key={f.formatoId}>
                <td>{f.nombre}</td><td>{f.unidadesPorPaquete}</td><td>{f.pesoPaquete ?? '—'}</td>
                <td>{f.precioPaquete ?? f.precioVenta}</td><td>{f.disponible}</td><td><Estado valor={f.estado} /></td>
                <td>
                  {puede(sesion, 'formatos.actualizar') && (
                    <Boton className="boton--chico" onClick={() => {
                      setEditId(f.formatoId)
                      setForm({ nombre: f.nombre, unidadesPorPaquete: String(f.unidadesPorPaquete), pesoPaquete: f.pesoPaquete ?? '', precioPaquete: f.precioPaquete ?? '', estado: f.estado })
                    }}>Editar</Boton>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
          {(puede(sesion, 'formatos.crear') || puede(sesion, 'formatos.actualizar')) && (
            <form className="form-grid form-grid--3" onSubmit={guardar}>
              <Campo etiqueta="Nombre" requerido><Entrada value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required /></Campo>
              <Campo etiqueta="Unidades/paquete" requerido><Entrada type="number" value={form.unidadesPorPaquete} onChange={(e) => setForm({ ...form, unidadesPorPaquete: e.target.value })} required /></Campo>
              <Campo etiqueta="Precio paquete"><Entrada type="number" step="any" value={form.precioPaquete} onChange={(e) => setForm({ ...form, precioPaquete: e.target.value })} /></Campo>
              <Campo etiqueta="Peso paquete"><Entrada type="number" step="any" value={form.pesoPaquete} onChange={(e) => setForm({ ...form, pesoPaquete: e.target.value })} /></Campo>
              {editId && <Campo etiqueta="Estado"><Seleccion value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}><option value="activo">activo</option><option value="inactivo">inactivo</option></Seleccion></Campo>}
              <div className="fila" style={{ alignItems: 'end' }}>
                <Boton tipo="submit" variante="primario">{editId ? 'Actualizar' : 'Agregar formato'}</Boton>
                {editId && <Boton onClick={() => setEditId(null)}>Cancelar</Boton>}
              </div>
            </form>
          )}
        </div>
      )}
    </Modal>
  )
}

export function DetalleVentaModal({ ventaId, sesion, onCerrar, onActualizado }) {
  const [venta, setVenta] = useState(null)
  const [comprobante, setComprobante] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [pago, setPago] = useState({ importe: '', medio: 'efectivo', estado: 'confirmado' })

  useEffect(() => {
    if (!ventaId) return
    let vivo = true
    api.ejecutar('GET', `/api/ventas/${ventaId}`, undefined, sesion)
      .then((v) => {
        if (!vivo) return
        setVenta(v)
        setComprobante(null)
        setError('')
        setPago((p) => ({ ...p, importe: String(v.saldo ?? v.total ?? '') }))
      })
      .catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [ventaId, sesion, tick])

  async function registrarPago(e) {
    e.preventDefault(); setError('')
    try {
      await api.ejecutar('POST', `/api/ventas/${ventaId}/pagos`, { importe: Number(pago.importe), medio: pago.medio, estado: pago.estado }, sesion)
      setTick((t) => t + 1); onActualizado('Pago registrado.')
    } catch (err) { setError(err.message) }
  }

  async function revisarPago(pagoId, aprobar) {
    try {
      await api.ejecutar('POST', `/api/ventas/${ventaId}/pagos/${pagoId}/revision`, { aprobar, motivo: aprobar ? null : 'Rechazado desde consola' }, sesion)
      setTick((t) => t + 1); onActualizado('Revisión de pago registrada.')
    } catch (err) { setError(err.message) }
  }

  async function verComprobante() {
    try { setComprobante(await api.ejecutar('GET', `/api/ventas/${ventaId}/comprobante`, undefined, sesion)) }
    catch (err) { setError(err.message) }
  }

  return (
    <Modal abierto={!!ventaId} ancho="lg" titulo={`Venta #${ventaId}`} onCerrar={onCerrar}>
      {error && <Alerta tono="error">{error}</Alerta>}
      {!venta ? <Cargando /> : (
        <div className="pila">
          <div className="fila fila--entre fila--wrap">
            <span>Cliente: <strong>{venta.cliente}</strong> · Total: <strong>{venta.total}</strong> · Saldo: <strong>{venta.saldo}</strong></span>
            <div className="fila">
              <Estado valor={venta.estado} /><Estado valor={venta.estadoPago} />
              {puede(sesion, 'ventas.leer') && <Boton className="boton--chico" onClick={verComprobante}>Ver comprobante</Boton>}
            </div>
          </div>
          <Tabla columnas={['Producto', 'Formato', 'Lote', 'Cant.', 'Precio', 'Desc.']}>
            {(venta.lineas ?? []).map((l, i) => (
              <tr key={i}><td>{l.producto}</td><td>{l.formato}</td><td>{l.codigoLote}</td><td>{l.cantidadPaquetes}</td><td>{l.precioUnitarioCobrado}</td><td>{l.descuentoLinea}</td></tr>
            ))}
          </Tabla>
          <Tabla columnas={['Pago #', 'Medio', 'Importe', 'Estado', 'Acciones']}>
            {(venta.pagos ?? []).map((p) => (
              <tr key={p.pagoId}>
                <td>#{p.pagoId}</td><td>{p.medio}</td><td>{p.importe}</td><td><Estado valor={p.estado} /></td>
                <td className="fila">
                  {p.estado === 'pendiente' && puede(sesion, 'pagos.revisar') && (
                    <>
                      <Boton className="boton--chico" variante="primario" onClick={() => revisarPago(p.pagoId, true)}>Aprobar</Boton>
                      <Boton className="boton--chico" variante="peligro" onClick={() => revisarPago(p.pagoId, false)}>Rechazar</Boton>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
          {puede(sesion, 'pagos.crear') && (
            <form className="form-grid form-grid--3" onSubmit={registrarPago}>
              <Campo etiqueta="Importe" requerido><Entrada type="number" step="any" value={pago.importe} onChange={(e) => setPago({ ...pago, importe: e.target.value })} required /></Campo>
              <Campo etiqueta="Medio"><Seleccion value={pago.medio} onChange={(e) => setPago({ ...pago, medio: e.target.value })}><option value="efectivo">efectivo</option><option value="qr">qr</option><option value="transferencia">transferencia</option><option value="tarjeta">tarjeta</option></Seleccion></Campo>
              <div className="fila" style={{ alignItems: 'end' }}><Boton tipo="submit" variante="primario">Registrar pago</Boton></div>
            </form>
          )}
          {comprobante && <pre className="mono texto-pequeno">{JSON.stringify(comprobante, null, 2)}</pre>}
        </div>
      )}
    </Modal>
  )
}

export function DetalleCompraModal({ pedidoId, sesion, onCerrar, onActualizado }) {
  const [compra, setCompra] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [almacenamientoId, setAlmacenamientoId] = useState('1')
  const [obs, setObs] = useState('')

  useEffect(() => {
    if (!pedidoId) return
    let vivo = true
    api.ejecutar('GET', `/api/compras/${pedidoId}`, undefined, sesion)
      .then((d) => { if (vivo) { setCompra(d); setError('') } })
      .catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [pedidoId, sesion, tick])

  async function recibirPendiente(e) {
    e.preventDefault(); setError('')
    const lineas = (compra?.lineas ?? []).filter((l) => l.cantidadPendiente > 0).map((l) => ({
      insumoId: l.insumoId, almacenamientoId: Number(almacenamientoId), cantidad: Number(l.cantidadPendiente),
    }))
    try {
      await api.ejecutar('POST', `/api/compras/${pedidoId}/recepciones`, { observaciones: obs || null, lineas }, sesion)
      setTick((t) => t + 1); onActualizado('Recepción registrada.')
    } catch (err) { setError(err.message) }
  }

  return (
    <Modal abierto={!!pedidoId} ancho="lg" titulo={`Compra #${pedidoId}`} onCerrar={onCerrar}>
      {error && <Alerta tono="error">{error}</Alerta>}
      {!compra ? <Cargando /> : (
        <div className="pila">
          <div className="fila fila--entre"><span>Proveedor: <strong>{compra.proveedor}</strong> · Total: <strong>{compra.importe}</strong></span><Estado valor={compra.estado} /></div>
          <Tabla columnas={['Insumo', 'Solicitado', 'Recibido', 'Pendiente', 'Costo']}>
            {(compra.lineas ?? []).map((l) => (
              <tr key={l.insumoId}><td>{l.insumo}</td><td>{l.cantidadSolicitada}</td><td>{l.cantidadRecibida}</td><td>{l.cantidadPendiente}</td><td>{l.costoUnitario}</td></tr>
            ))}
          </Tabla>
          {puede(sesion, 'compras.recibir') && (compra.lineas ?? []).some((l) => l.cantidadPendiente > 0) && (
            <form className="form-grid form-grid--3" onSubmit={recibirPendiente}>
              <Campo etiqueta="Almacén destino ID" requerido><Entrada type="number" value={almacenamientoId} onChange={(e) => setAlmacenamientoId(e.target.value)} required /></Campo>
              <Campo etiqueta="Observaciones"><Entrada value={obs} onChange={(e) => setObs(e.target.value)} /></Campo>
              <div className="fila" style={{ alignItems: 'end' }}><Boton tipo="submit" variante="primario">Recibir saldo pendiente</Boton></div>
            </form>
          )}
        </div>
      )}
    </Modal>
  )
}

export function DetalleOrdenModal({ ordenId, sesion, onCerrar, onActualizado }) {
  const [orden, setOrden] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [almId, setAlmId] = useState('1')
  const [res, setRes] = useState({ cantidadObtenida: '', cantidadAprobada: '', formatoId: '1', cantidadPaquetes: '', fechaVencimiento: '' })

  useEffect(() => {
    if (!ordenId) return
    let vivo = true
    api.ejecutar('GET', `/api/produccion/ordenes/${ordenId}`, undefined, sesion)
      .then((d) => {
        if (!vivo) return
        setOrden(d); setError('')
        setRes((r) => ({ ...r, cantidadObtenida: String(d.cantidadPlanificada ?? ''), cantidadAprobada: String(d.cantidadPlanificada ?? '') }))
      })
      .catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [ordenId, sesion, tick])

  async function accion(ruta, body, msg) {
    setError('')
    try { await api.ejecutar('POST', ruta, body, sesion); setTick((t) => t + 1); onActualizado(msg) }
    catch (err) { setError(err.message) }
  }

  return (
    <Modal abierto={!!ordenId} ancho="lg" titulo={`Orden de producción #${ordenId}`} onCerrar={onCerrar}>
      {error && <Alerta tono="error">{error}</Alerta>}
      {!orden ? <Cargando /> : (
        <div className="pila">
          <div className="fila fila--entre">
            <span>Producto: <strong>{orden.producto}</strong> · Planificada: <strong>{orden.cantidadPlanificada}</strong></span>
            <div className="fila">
              <Estado valor={orden.estado} />
              {orden.estado === 'planificada' && puede(sesion, 'produccion.ejecutar') && (
                <Boton variante="primario" className="boton--chico" onClick={() => accion(`/api/produccion/ordenes/${ordenId}/iniciar`, undefined, 'Orden iniciada.')}>Iniciar</Boton>
              )}
            </div>
          </div>
          <Tabla columnas={['Insumo', 'Previsto', 'Consumido', 'Costo']}>
            {(orden.consumos ?? []).map((c) => (
              <tr key={c.insumoId}><td>{c.insumo}</td><td>{c.cantidadPrevista}</td><td>{c.cantidadConsumida}</td><td>{c.importeConsumido}</td></tr>
            ))}
          </Tabla>
          {orden.estado === 'en_proceso' && puede(sesion, 'produccion.ejecutar') && (
            <>
              <div className="fila">
                <Entrada type="number" style={{ maxWidth: 160 }} placeholder="Almacén insumos ID" value={almId} onChange={(e) => setAlmId(e.target.value)} />
                <Boton variante="secundario" onClick={() => accion(`/api/produccion/ordenes/${ordenId}/consumos`, {
                  lineas: (orden.consumos ?? []).map((c) => ({ insumoId: c.insumoId, almacenamientoId: Number(almId), cantidad: Number(c.cantidadPrevista) })),
                }, 'Consumos registrados.')}>Registrar consumo previsto</Boton>
              </div>
              <form className="form-grid form-grid--3" onSubmit={(e) => {
                e.preventDefault()
                accion(`/api/produccion/ordenes/${ordenId}/resultados`, {
                  cantidadObtenida: Number(res.cantidadObtenida),
                  cantidadAprobada: Number(res.cantidadAprobada),
                  fechaVencimiento: res.fechaVencimiento || null,
                  distribucion: res.cantidadPaquetes ? [{ formatoId: Number(res.formatoId), almacenamientoId: Number(almId), cantidadPaquetes: Number(res.cantidadPaquetes) }] : null,
                  almacenamientoId: Number(almId),
                }, 'Producción finalizada.')
              }}>
                <Campo etiqueta="Obtenida"><Entrada type="number" value={res.cantidadObtenida} onChange={(e) => setRes({ ...res, cantidadObtenida: e.target.value })} required /></Campo>
                <Campo etiqueta="Aprobada"><Entrada type="number" value={res.cantidadAprobada} onChange={(e) => setRes({ ...res, cantidadAprobada: e.target.value })} required /></Campo>
                <Campo etiqueta="Vencimiento"><Entrada type="date" value={res.fechaVencimiento} onChange={(e) => setRes({ ...res, fechaVencimiento: e.target.value })} /></Campo>
                <Campo etiqueta="Formato ID"><Entrada type="number" value={res.formatoId} onChange={(e) => setRes({ ...res, formatoId: e.target.value })} /></Campo>
                <Campo etiqueta="Paquetes a almacenar"><Entrada type="number" value={res.cantidadPaquetes} onChange={(e) => setRes({ ...res, cantidadPaquetes: e.target.value })} /></Campo>
                <div className="fila" style={{ alignItems: 'end' }}><Boton tipo="submit" variante="primario">Finalizar orden</Boton></div>
              </form>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

export function DetallePedidoModal({ pedidoId, sesion, onCerrar, onActualizado }) {
  const [pedido, setPedido] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [estado, setEstado] = useState('en_preparacion')
  const [motivo, setMotivo] = useState('')

  useEffect(() => {
    if (!pedidoId) return
    let vivo = true
    api.ejecutar('GET', `/api/pedidos/${pedidoId}`, undefined, sesion)
      .then((d) => { if (vivo) { setPedido(d); setError('') } })
      .catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [pedidoId, sesion, tick])

  async function post(ruta, body, msg) {
    setError('')
    try { await api.ejecutar('POST', ruta, body, sesion); setTick((t) => t + 1); onActualizado(msg) }
    catch (e) { setError(e.message) }
  }

  return (
    <Modal abierto={!!pedidoId} ancho="lg" titulo={`Pedido #${pedidoId}`} onCerrar={onCerrar}>
      {error && <Alerta tono="error">{error}</Alerta>}
      {!pedido ? <Cargando /> : (
        <div className="pila">
          <div className="fila fila--entre fila--wrap">
            <span>Modalidad: <strong>{pedido.modalidad}</strong> · Total: <strong>{pedido.total}</strong> · Venta #{pedido.ventaId ?? '—'}</span>
            <Estado valor={pedido.estado} />
          </div>
          <Tabla columnas={['Producto', 'Formato', 'Paquetes', 'Precio', 'Importe']}>
            {(pedido.lineas ?? []).map((l) => (
              <tr key={l.formatoId}><td>{l.producto}</td><td>{l.formato}</td><td>{l.cantidadPaquetes}</td><td>{l.precioUnitario}</td><td>{l.importe}</td></tr>
            ))}
          </Tabla>
          {puede(sesion, 'pedidos.gestionar') && (
            <div className="fila fila--wrap">
              <Seleccion style={{ maxWidth: 200 }} value={estado} onChange={(e) => setEstado(e.target.value)}>
                <option value="en_preparacion">en_preparacion</option>
                <option value="listo_para_retiro">listo_para_retiro</option>
                <option value="en_camino">en_camino</option>
              </Seleccion>
              <Boton variante="secundario" onClick={() => post(`/api/pedidos/${pedidoId}/estado`, { estado }, 'Estado actualizado.')}>Cambiar estado</Boton>
              <Boton variante="primario" onClick={() => post(`/api/pedidos/${pedidoId}/confirmar`, { promocionIds: [] }, 'Pedido confirmado.')}>Confirmar</Boton>
              <Boton variante="secundario" onClick={() => post(`/api/pedidos/${pedidoId}/retiro`, {}, 'Retiro registrado.')}>Registrar retiro</Boton>
              <Entrada style={{ maxWidth: 180 }} placeholder="Motivo cancelación" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              <Boton variante="peligro" onClick={() => post(`/api/pedidos/${pedidoId}/cancelar`, { motivo: motivo || 'Cancelado por backoffice' }, 'Pedido cancelado.')}>Cancelar</Boton>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
