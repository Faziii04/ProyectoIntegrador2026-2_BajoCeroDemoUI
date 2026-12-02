import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { puede } from '../session'
import { Alerta, Boton, Campo, Cargando, Entrada, Estado, Icono, Modal, Seleccion, Tabla, Tarjeta, Vacio } from '../ui'

const PANTALLAS = {
  Inventory: [
    { id: 'productos', titulo: 'Productos', descripcion: 'Catálogo comercial, formatos, precios e imágenes.', ruta: '/api/productos?pagina=1&tamano=50', permiso: 'productos.leer', columnas: [['nombre', 'Producto'], ['categoria', 'Categoría'], ['precio', 'Precio base'], ['disponible', 'Disponible'], ['estado', 'Estado']], alta: { titulo: 'Nuevo producto', ruta: '/api/productos', permiso: 'productos.crear', campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['categoria', 'Categoría'], ['presentacion', 'Presentación'], ['unidadVenta', 'Unidad de venta'], ['pesoUnitario', 'Peso por unidad', 'number'], ['precio', 'Precio', 'number'], ['imagenUrl', 'URL de imagen'], ['nivelMinimo', 'Nivel mínimo', 'number']] } },
    { id: 'insumos', titulo: 'Insumos', descripcion: 'Materias primas, costos promedio y niveles mínimos.', ruta: '/api/insumos?pagina=1&tamano=50', permiso: 'insumos.leer', columnas: [['nombre', 'Insumo'], ['unidadMedida', 'Unidad'], ['existenciaTotal', 'Existencia'], ['nivelMinimo', 'Mínimo'], ['estado', 'Estado']], alta: { titulo: 'Registrar insumo', ruta: '/api/insumos', permiso: 'insumos.crear', campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['imagenUrl', 'URL de imagen'], ['unidadMedida', 'Unidad de medida'], ['nivelMinimo', 'Nivel mínimo', 'number'], ['almacenamientoIds', 'IDs de almacenes (separados por coma)']] } },
    { id: 'existencias', titulo: 'Existencias', descripcion: 'Stock físico y disponible por almacén y lote.', ruta: '/api/inventario/existencias', permiso: 'inventario.leer', columnas: [['producto', 'Producto'], ['formato', 'Formato'], ['lote', 'Lote'], ['almacenamiento', 'Almacén'], ['cantidadFisica', 'Físico'], ['cantidadReservada', 'Reservado'], ['disponible', 'Disponible']] },
    { id: 'lotes', titulo: 'Lotes', descripcion: 'Lotes de producto, vencimientos y estado de calidad.', ruta: '/api/inventario/lotes', permiso: 'inventario.leer', columnas: [['codigoLote', 'Lote'], ['producto', 'Producto'], ['fechaElaboracion', 'Elaboración'], ['fechaVencimiento', 'Vencimiento'], ['estado', 'Estado']] },
    { id: 'movimientos', titulo: 'Movimientos', descripcion: 'Entradas, salidas, traslados, ajustes y pérdidas.', ruta: '/api/inventario/movimientos?pagina=1&tamano=50', permiso: 'inventario.leer', columnas: [['tipo', 'Tipo'], ['fechaHora', 'Fecha'], ['producto', 'Producto'], ['cantidad', 'Cantidad'], ['motivo', 'Motivo']] },
    { id: 'almacenes', titulo: 'Almacenes', descripcion: 'Ubicaciones de almacenamiento de producto e insumos.', ruta: '/api/almacenes', permiso: 'almacenes.leer', columnas: [['nombre', 'Almacén'], ['tipo', 'Tipo'], ['direccion', 'Dirección'], ['estado', 'Estado']], alta: { titulo: 'Nuevo almacén', ruta: '/api/almacenes', permiso: 'almacenes.crear', campos: [['nombre', 'Nombre'], ['tipo', 'Tipo'], ['direccion', 'Dirección'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]] } },
  ],
  'Purchases & production': [
    { id: 'compras', titulo: 'Órdenes de compra', descripcion: 'Solicitudes a proveedores y recepción parcial o total.', ruta: '/api/compras?pagina=1&tamano=50', permiso: 'compras.leer', columnas: [['pedidoId', 'Compra'], ['proveedor', 'Proveedor'], ['fechaPedido', 'Fecha'], ['estado', 'Estado'], ['importe', 'Total']], alta: { titulo: 'Nueva compra', ruta: '/api/compras', permiso: 'compras.crear', campos: [['proveedorId', 'Proveedor ID', 'number'], ['fechaPedido', 'Fecha', 'date'], ['fechaRecepcionEsperada', 'Recepción esperada', 'date'], ['observaciones', 'Observaciones', 'textarea'], ['lineas', 'Líneas (insumoId,cantidad,costo); una por línea', 'textarea']] } },
    { id: 'produccion', titulo: 'Órdenes de producción', descripcion: 'Planificación, consumo de insumos y resultados por lote.', ruta: '/api/produccion/ordenes', permiso: 'produccion.leer', columnas: [['ordenId', 'Orden'], ['producto', 'Producto'], ['cantidadPlanificada', 'Planificadas'], ['estado', 'Estado'], ['fechaCreacion', 'Creada']], alta: { titulo: 'Nueva orden de producción', ruta: '/api/produccion/ordenes', permiso: 'produccion.crear', campos: [['productoId', 'Producto ID', 'number'], ['cantidadPlanificada', 'Cantidad planificada', 'number'], ['fechaCreacion', 'Fecha', 'date']] } },
    { id: 'recetas', titulo: 'Recetas', descripcion: 'Insumos y cantidades requeridas por producto.', ruta: '/api/produccion/recetas?productoId=1', permiso: 'produccion.leer' },
    { id: 'proveedores', titulo: 'Proveedores', descripcion: 'Directorio y datos de contacto de proveedores.', ruta: '/api/proveedores?pagina=1&tamano=50', permiso: 'proveedores.leer', columnas: [['razonSocial', 'Proveedor'], ['identificacion', 'Identificación'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['estado', 'Estado']], alta: { titulo: 'Registrar proveedor', ruta: '/api/proveedores', permiso: 'proveedores.crear', campos: [['razonSocial', 'Razón social'], ['identificacion', 'Identificación'], ['direccion', 'Dirección'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['contacto', 'Contacto']] } },
  ],
  'Sales & customers': [
    { id: 'ventas', titulo: 'Ventas', descripcion: 'Ventas de mostrador y pedidos, cobros y comprobantes.', ruta: '/api/ventas?pagina=1&tamano=50', permiso: 'ventas.leer', columnas: [['ventaId', 'Venta'], ['cliente', 'Cliente'], ['fecha', 'Fecha'], ['total', 'Total'], ['saldo', 'Saldo'], ['estado', 'Estado'], ['estadoPago', 'Pago']] },
    { id: 'promociones', titulo: 'Promociones', descripcion: 'Reglas vigentes y descuentos aplicados.', ruta: '/api/promociones?vigentes=true', permiso: 'promociones.leer', columnas: [['nombre', 'Promoción'], ['tipoDescuento', 'Descuento'], ['valorDescuento', 'Valor'], ['fechaInicio', 'Desde'], ['fechaFin', 'Hasta'], ['estado', 'Estado']], alta: { titulo: 'Nueva promoción', ruta: '/api/promociones', permiso: 'promociones.crear', campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['tipoDescuento', 'Tipo', 'select', ['porcentaje', 'monto_fijo']], ['valorDescuento', 'Valor', 'number'], ['fechaInicio', 'Inicio', 'date'], ['fechaFin', 'Fin', 'date'], ['productoIds', 'IDs de productos (separados por coma)']] } },
    { id: 'activos', titulo: 'Envases y activos', descripcion: 'Botellones, dispensers, préstamos, devoluciones y reposición.', ruta: '/api/activos/prestamos?pagina=1&tamano=50', permiso: 'activos.leer', columnas: [['prestamoId', 'Préstamo'], ['cliente', 'Cliente'], ['tipoActivo', 'Activo'], ['cantidad', 'Entregados'], ['fechaEntrega', 'Fecha'], ['plazoDevolucion', 'Devolución prevista'], ['estado', 'Estado']] },
    { id: 'credito', titulo: 'Crédito y saldos', descripcion: 'Límites, plazos y cuentas pendientes por cliente.', ruta: '/api/clientes/1/saldos', permiso: 'credito.leer' },
  ],
  'Web orders & delivery': [
    { id: 'pedidos', titulo: 'Pedidos web', descripcion: 'Pedidos, preparación, reservas y solicitudes de reembolso.', ruta: '/api/reportes/reparto', permiso: 'pedidos.gestionar', columnas: [['pedidoClienteId', 'Pedido'], ['cliente', 'Cliente'], ['estado', 'Estado entrega'], ['fechaHoraEstado', 'Actualizado'], ['incidencias', 'Incidencias']] },
    { id: 'zonas', titulo: 'Zonas y tarifas', descripcion: 'Cobertura geográfica y costos de envío vigentes.', ruta: '/api/logistica/zonas', permiso: 'logistica.leer', columnas: [['zonaId', 'Zona'], ['nombre', 'Nombre'], ['estado', 'Estado']] },
    { id: 'flota', titulo: 'Flota y repartidores', descripcion: 'Disponibilidad de vehículos, SOAT y asignaciones.', ruta: '/api/logistica/vehiculos', permiso: 'logistica.leer', columnas: [['vehiculoId', 'Vehículo'], ['placa', 'Placa'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['estadoOperativo', 'Estado'], ['vencimientoSoat', 'SOAT']] },
    { id: 'recorridos', titulo: 'Recorridos', descripcion: 'Paradas, carga, ruta propuesta y cierre de recorrido.', ruta: '/api/reportes/reparto', permiso: 'logistica.leer', columnas: [['recorridoId', 'Recorrido'], ['repartidor', 'Repartidor'], ['placa', 'Vehículo'], ['estado', 'Estado'], ['distanciaEstimada', 'Distancia']] },
    { id: 'notificaciones', titulo: 'Notificaciones', descripcion: 'Estado de avisos al cliente y comprobantes enviados.', ruta: '/api/notificaciones', permiso: 'notificaciones.gestionar', columnas: [['tipoRegistro', 'Tipo'], ['tipo', 'Notificación'], ['destino', 'Destino'], ['resultado', 'Resultado'], ['intentos', 'Intentos']] },
  ],
  'Reports & system': [
    { id: 'panel', titulo: 'Panel de indicadores', descripcion: 'Ventas de hoy, pedidos pendientes, entregas y alertas.', ruta: '/api/panel', permiso: 'panel.leer' },
    { id: 'ventas', titulo: 'Ventas', descripcion: 'Resultados comerciales y cobros por período.', ruta: '/api/reportes/ventas', permiso: 'reportes.leer' },
    { id: 'inventario', titulo: 'Inventario y vencimientos', descripcion: 'Existencias, movimientos y lotes próximos a vencer.', ruta: '/api/reportes/vencimientos?dias=30', permiso: 'reportes.leer' },
    { id: 'cobranza', titulo: 'Cuentas por cobrar', descripcion: 'Saldos, vencimientos y pedidos aún no entregados.', ruta: '/api/reportes/cobranza', permiso: 'reportes.leer' },
    { id: 'reparto', titulo: 'Desempeño de reparto', descripcion: 'Entregas, intentos fallidos y conciliación de carga.', ruta: '/api/reportes/reparto', permiso: 'reportes.leer' },
    { id: 'activos', titulo: 'Activos prestados', descripcion: 'Préstamos vigentes, devoluciones y reposiciones.', ruta: '/api/reportes/activos', permiso: 'reportes.leer' },
    { id: 'cancelaciones', titulo: 'Cancelaciones y reembolsos', descripcion: 'Pedidos cancelados e importes por devolver.', ruta: '/api/reportes/cancelaciones', permiso: 'reportes.leer' },
    { id: 'alertas', titulo: 'Alertas', descripcion: 'Incidencias de stock, vencimientos y entregas.', ruta: '/api/alertas', permiso: 'alertas.leer', columnas: [['tipo', 'Alerta'], ['fechaGeneracion', 'Fecha'], ['estado', 'Estado'], ['observacion', 'Detalle']] },
    { id: 'auditoria', titulo: 'Auditoría', descripcion: 'Actividad registrada por el sistema.', ruta: '/api/auditoria?pagina=1&tamano=50', permiso: 'auditoria.leer', columnas: [['fechaHora', 'Fecha'], ['entidad', 'Entidad'], ['operacion', 'Operación'], ['empleadoId', 'Empleado'], ['clienteId', 'Cliente']] },
  ],
}

const fmt = (value) => {
  if (value == null || value === '') return '—'
  if (typeof value === 'object') return Array.isArray(value) ? `${value.length} registros` : JSON.stringify(value)
  return String(value)
}

function arrayData(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  for (const value of Object.values(data ?? {})) if (Array.isArray(value)) return value
  return []
}

function MetricGrid({ data }) {
  const entries = Object.entries(data ?? {}).filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value)).slice(0, 8)
  if (!entries.length) return null
  return <div className="rejilla rejilla--4">{entries.map(([key, value]) => <div className="stat" key={key}><span className="stat__etiqueta">{key.replaceAll(/([A-Z])/g, ' $1')}</span><strong className="stat__valor">{fmt(value)}</strong></div>)}</div>
}

export default function OperacionesView({ sesion, grupo }) {
  const pages = PANTALLAS[grupo] ?? PANTALLAS.Inventory
  const [activeId, setActiveId] = useState(pages[0].id)
  const page = pages.find((item) => item.id === activeId) ?? pages[0]
  const [resultado, setResultado] = useState({ ruta: null, data: null, error: '', cargando: true })
  const loading = resultado.ruta !== page.ruta || resultado.cargando
  const data = resultado.ruta === page.ruta ? resultado.data : null
  const error = resultado.ruta === page.ruta ? resultado.error : ''
  const [refresh, setRefresh] = useState(0)
  const [showCreate, setShowCreate] = useState(false)
  const [values, setValues] = useState({})
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    api.ejecutar('GET', page.ruta, undefined, sesion)
      .then((result) => { if (active) setResultado({ ruta: page.ruta, data: result, error: '', cargando: false }) })
      .catch((e) => { if (active) setResultado({ ruta: page.ruta, data: null, error: e.message, cargando: false }) })
    return () => { active = false }
  }, [page.ruta, refresh, sesion])

  const rows = useMemo(() => arrayData(data), [data])
  const campos = page.alta?.campos ?? []

  async function crear(event) {
    event.preventDefault()
    if (!page.alta || !puede(sesion, page.alta.permiso)) return
    const payload = {}
    for (const [key, , type] of campos) {
      const raw = values[key]
      if (raw === undefined || raw === '') continue
      if (type === 'number') payload[key] = Number(raw)
      else if (key.endsWith('Ids')) payload[key] = String(raw).split(',').map((item) => Number(item.trim())).filter(Number.isFinite)
      else if (key === 'lineas') payload.lineas = String(raw).split('\n').filter(Boolean).map((line) => { const [insumoId, cantidad, costoUnitario] = line.split(',').map(Number); return { insumoId, cantidad, costoUnitario } })
      else payload[key] = raw
    }
    try {
      await api.ejecutar('POST', page.alta.ruta, payload, sesion)
      setShowCreate(false); setValues({}); setNotice(`${page.alta.titulo} guardado correctamente.`); setRefresh((n) => n + 1)
    } catch (e) { setResultado((prev) => ({ ...prev, ruta: page.ruta, error: e.message })) }
  }

  async function rowAction(row, action) {
    const id = row.ventaId ?? row.pedidoClienteId ?? row.entregaId ?? row.alertaId
    if (!id) return
    try {
      if (action === 'confirm') await api.ejecutar('POST', `/api/ventas/${id}/confirmar`, { confirmarEntrega: true }, sesion)
      if (action === 'attend') await api.ejecutar('POST', `/api/alertas/${id}/atender`, { observacion: 'Revisada desde el panel' }, sesion)
      setNotice('La operación se completó.'); setRefresh((n) => n + 1)
    } catch (e) { setResultado((prev) => ({ ...prev, ruta: page.ruta, error: e.message })) }
  }

  async function exportar() {
    const report = page.id === 'panel' ? 'ventas' : page.id === 'inventario' ? 'vencimientos' : page.id
    try {
      const file = await api.ejecutar('GET', `/api/reportes/${report}/exportar`, undefined, sesion)
      if (file?.archivo) { const url = URL.createObjectURL(file.archivo); const a = document.createElement('a'); a.href = url; a.download = file.nombre; a.click(); URL.revokeObjectURL(url) }
    } catch (e) { setResultado((prev) => ({ ...prev, ruta: page.ruta, error: e.message })) }
  }

  return <div className="pila">
    <div className="pagina"><div><h1 className="pagina__titulo">{grupo === 'Inventory' ? 'Inventario' : grupo === 'Purchases & production' ? 'Compras y producción' : grupo === 'Sales & customers' ? 'Ventas y clientes' : grupo === 'Web orders & delivery' ? 'Pedidos y reparto' : 'Reportes y control'}</h1><p className="pagina__desc">Operación diaria de BajoCero.</p></div><div className="pagina__acciones"><Boton variante="secundario" onClick={() => setRefresh((n) => n + 1)}><Icono nombre="refrescar" tamano={16}/>Actualizar</Boton>{page.alta && puede(sesion, page.alta.permiso) && <Boton variante="primario" onClick={() => { setValues({}); setShowCreate(true) }}><Icono nombre="mas" tamano={16}/>Nuevo</Boton>}</div></div>
    <div className="dominio-tabs">{pages.map((item) => <button key={item.id} className={`dominio-tab ${activeId === item.id ? 'dominio-tab--active' : ''}`} onClick={() => { setActiveId(item.id); setNotice('') }}>{item.titulo}</button>)}</div>
    {notice && <Alerta tono="exito">{notice}</Alerta>}{error && <Alerta tono="error">{error}</Alerta>}
    <Tarjeta titulo={page.titulo} descripcion={page.descripcion} acciones={page.id.startsWith('ventas') || grupo === 'Reports & system' ? <Boton variante="secundario" className="boton--chico" onClick={exportar}>Exportar Excel</Boton> : null}>
      {loading ? <Cargando/> : data == null ? <Vacio titulo="No se pudo cargar la información" detalle={error}/> : <>
        {!Array.isArray(data) && <MetricGrid data={data}/>}
        {page.columnas && rows.length > 0 ? <Tabla columnas={page.columnas.map(([, label]) => label)}>{rows.map((row, index) => <tr key={row.id ?? row.productoId ?? row.ventaId ?? row.pedidoId ?? row.pedidoClienteId ?? row.alertaId ?? index}>{page.columnas.map(([key]) => <td key={key}>{key.toLowerCase().includes('estado') ? <Estado valor={row[key]}/> : fmt(row[key])}</td>)}{['ventas', 'alertas'].includes(page.id) && <td><Boton className="boton--chico" variante="secundario" onClick={() => rowAction(row, page.id === 'ventas' ? 'confirm' : 'attend')}>{page.id === 'ventas' ? 'Confirmar' : 'Atender'}</Boton></td>}</tr>)}</Tabla> : rows.length ? <div className="domain-cards">{rows.map((row, i) => <article className="domain-card" key={row.id ?? row.productoId ?? row.ventaId ?? row.pedidoId ?? i}><div className="fila fila--entre"><strong>{row.nombre ?? row.producto ?? row.cliente ?? row.tipo ?? `${page.titulo} ${i + 1}`}</strong>{row.estado && <Estado valor={row.estado}/>}</div><div className="domain-card__details">{Object.entries(row).filter(([, value]) => value != null && typeof value !== 'object').slice(0, 6).map(([key, value]) => <span key={key}><small>{key.replaceAll(/([A-Z])/g, ' $1')}</small>{fmt(value)}</span>)}</div></article>)}</div> : <Vacio titulo="Todavía no hay registros" detalle="Cuando registres operaciones, aparecerán aquí."/>}
      </>}
    </Tarjeta>
    {page.alta && <Modal abierto={showCreate} titulo={page.alta.titulo} descripcion="Completa los datos para registrar la operación." onCerrar={() => setShowCreate(false)} pie={<><Boton onClick={() => setShowCreate(false)}>Cancelar</Boton><Boton variante="primario" tipo="submit" form="nuevo-registro">Guardar</Boton></>}>
      <form id="nuevo-registro" className="form-grid form-grid--2" onSubmit={crear}>{campos.map(([key, label, type, options]) => <Campo key={key} etiqueta={label}><Field type={type} options={options} value={values[key] ?? ''} onChange={(value) => setValues((v) => ({ ...v, [key]: value }))}/></Campo>)}</form>
    </Modal>}
  </div>
}

function Field({ type, options, value, onChange }) {
  if (type === 'textarea') return <textarea className="entrada entrada--area" value={value} onChange={(e) => onChange(e.target.value)}/>
  if (type === 'select') return <Seleccion value={value || options?.[0]} onChange={(e) => onChange(e.target.value)}>{options?.map((option) => <option key={option}>{option}</option>)}</Seleccion>
  return <Entrada type={type === 'number' || type === 'date' ? type : 'text'} value={value} onChange={(e) => onChange(e.target.value)}/>
}
