import { useMemo, useState } from 'react'
import { api } from '../api'
import { Alerta, Boton, Tarjeta } from '../ui'

const endpoint = (grupo, titulo, metodo, ruta, cuerpo) => ({ grupo, titulo, metodo, ruta, cuerpo })

const ENDPOINTS = [
  endpoint('Acceso', 'API health', 'GET', '/api/salud'),
  endpoint('Acceso', 'Login', 'POST', '/api/auth/login', { usuario: '', contrasena: '', tipo: 'empleado' }),
  endpoint('Acceso', 'Login context', 'GET', '/api/auth/contexto'),
  endpoint('Acceso', 'Setup status', 'GET', '/api/setup/estado'),
  endpoint('Acceso', 'Bootstrap administrator', 'POST', '/api/setup/administrador', { token: '', nombreUsuario: '', contrasena: '', nombres: '', apellidos: '', ci: '', correo: '', telefono: '' }),
  endpoint('Acceso', 'List permissions', 'GET', '/api/permisos'),
  endpoint('Accounts', 'List clients', 'GET', '/api/clientes?pagina=1&tamano=20'),
  endpoint('Accounts', 'Create client', 'POST', '/api/clientes', { tipo: 'particular', razonSocial: '', ci: '', nit: '', correo: '', telefono: '', preferidoCanal: 'correo' }),
  endpoint('Accounts', 'Self registration', 'POST', '/api/clientes/autorregistro', { nombreUsuario: '', contrasena: '', tipo: 'particular', razonSocial: '', ci: '', correo: '', telefono: '' }),
  endpoint('Accounts', 'Get client', 'GET', '/api/clientes/1'),
  endpoint('Accounts', 'Update client', 'PUT', '/api/clientes/1', { razonSocial: '', correo: '', telefono: '', preferidoCanal: 'correo', estado: 'activo' }),
  endpoint('Accounts', 'Client addresses', 'GET', '/api/clientes/1/direcciones'),
  endpoint('Accounts', 'Create address', 'POST', '/api/clientes/1/direcciones', { alias: 'Casa', direccion: '', referencias: '', latitud: -16.5, longitud: -68.13, contactoRecepcion: '', telefonoRecepcion: '', zonaId: 1 }),
  endpoint('Accounts', 'Update address', 'PUT', '/api/clientes/1/direcciones/1', { alias: 'Casa', direccion: '', referencias: '', latitud: -16.5, longitud: -68.13, contactoRecepcion: '', telefonoRecepcion: '', zonaId: 1, estado: 'activa' }),
  endpoint('Accounts', 'List employees', 'GET', '/api/empleados?pagina=1&tamano=20'),
  endpoint('Accounts', 'Create employee', 'POST', '/api/empleados', { nombreUsuario: '', contrasena: '', nombres: '', apellidos: '', ci: '', correo: '', telefono: '', perfilFotoUrl: null, rolIds: [] }),
  endpoint('Accounts', 'Get employee', 'GET', '/api/empleados/1'),
  endpoint('Accounts', 'Deactivate employee', 'POST', '/api/empleados/1/desactivar', { motivo: 'Cambio de personal' }),
  endpoint('Accounts', 'Reactivate employee', 'POST', '/api/empleados/1/reactivar', {}),
  endpoint('Accounts', 'Employee roles', 'GET', '/api/empleados/1/roles'),
  endpoint('Accounts', 'Assign employee role', 'POST', '/api/empleados/1/roles', { rolId: 1, fechaInicio: '2026-01-01' }),
  endpoint('Accounts', 'Close employee role', 'PUT', '/api/empleados/1/roles/1', { fechaFin: '2026-12-31' }),
  endpoint('Accounts', 'List roles', 'GET', '/api/roles'),
  endpoint('Accounts', 'Create role', 'POST', '/api/roles', { nombre: '', descripcion: '' }),
  endpoint('Accounts', 'Get role', 'GET', '/api/roles/1'),
  endpoint('Accounts', 'Update role', 'PUT', '/api/roles/1', { nombre: '', descripcion: '', estado: 'activo' }),
  endpoint('Accounts', 'Set role permissions', 'PUT', '/api/roles/1/permisos', { permisos: [] }),
  endpoint('Accounts', 'Client history', 'GET', '/api/clientes/1/historial'),
  endpoint('Accounts', 'Customer self history', 'GET', '/api/clientes/yo/historial'),
  endpoint('Accounts', 'Customer purchases history', 'GET', '/api/clientes/yo/historial/compras?pagina=1&tamano=10'),
  endpoint('Accounts', 'Customer orders history', 'GET', '/api/clientes/yo/historial/pedidos?pagina=1&tamano=10'),
  endpoint('Accounts', 'Any client purchase history', 'GET', '/api/clientes/1/historial/compras?pagina=1&tamano=10'),
  endpoint('Accounts', 'Any client order history', 'GET', '/api/clientes/1/historial/pedidos?pagina=1&tamano=10'),
  endpoint('Accounts', 'Global search', 'GET', '/api/busqueda?texto=helado&limite=20'),
  endpoint('Suppliers & catalog', 'List suppliers', 'GET', '/api/proveedores?pagina=1&tamano=20'),
  endpoint('Suppliers & catalog', 'Create supplier', 'POST', '/api/proveedores', { razonSocial: '', identificacion: '', direccion: '', telefono: '', correo: '', contacto: '' }),
  endpoint('Suppliers & catalog', 'Get supplier', 'GET', '/api/proveedores/1'),
  endpoint('Suppliers & catalog', 'Update supplier', 'PUT', '/api/proveedores/1', { razonSocial: '', identificacion: '', direccion: '', telefono: '', correo: '', contacto: '', estado: 'activo' }),
  endpoint('Suppliers & catalog', 'List warehouses', 'GET', '/api/almacenes'),
  endpoint('Suppliers & catalog', 'Create warehouse', 'POST', '/api/almacenes', { nombre: '', tipo: 'principal', direccion: '', estado: 'activo' }),
  endpoint('Suppliers & catalog', 'Get warehouse', 'GET', '/api/almacenes/1'),
  endpoint('Suppliers & catalog', 'Update warehouse', 'PUT', '/api/almacenes/1', { nombre: '', tipo: 'principal', direccion: '', estado: 'activo' }),
  endpoint('Suppliers & catalog', 'List ingredients', 'GET', '/api/insumos?pagina=1&tamano=20'),
  endpoint('Suppliers & catalog', 'Create ingredient', 'POST', '/api/insumos', { nombre: '', descripcion: '', imagenUrl: null, unidadMedida: 'kg', nivelMinimo: 0, almacenamientoId: 1 }),
  endpoint('Suppliers & catalog', 'Update ingredient', 'PUT', '/api/insumos/1', { nombre: '', descripcion: '', imagenUrl: null, unidadMedida: 'kg', nivelMinimo: 0, estado: 'activo' }),
  endpoint('Suppliers & catalog', 'List products', 'GET', '/api/productos?pagina=1&tamano=20'),
  endpoint('Suppliers & catalog', 'Product categories', 'GET', '/api/productos/categorias'),
  endpoint('Suppliers & catalog', 'Create product', 'POST', '/api/productos', { nombre: '', descripcion: '', categoria: '', presentacion: '', unidadVenta: '', pesoUnitario: 1, precio: 0, imagenUrl: null, nivelMinimo: 0 }),
  endpoint('Suppliers & catalog', 'Get product', 'GET', '/api/productos/1'),
  endpoint('Suppliers & catalog', 'Update product', 'PUT', '/api/productos/1', { nombre: '', descripcion: '', categoria: '', presentacion: '', unidadVenta: '', pesoUnitario: 1, precio: 0, imagenUrl: null, estado: 'activo' }),
  endpoint('Suppliers & catalog', 'Product formats', 'GET', '/api/productos/1/formatos'),
  endpoint('Suppliers & catalog', 'Create package format', 'POST', '/api/productos/1/formatos', { nombre: '', unidadesPorPaquete: 1, precioPaquete: 0, pesoPaquete: 1 }),
  endpoint('Suppliers & catalog', 'Update package format', 'PUT', '/api/productos/1/formatos/1', { nombre: '', unidadesPorPaquete: 1, precioPaquete: 0, pesoPaquete: 1, estado: 'activo' }),
  endpoint('Purchases & production', 'List purchases', 'GET', '/api/compras?pagina=1&tamano=20'),
  endpoint('Purchases & production', 'Create purchase order', 'POST', '/api/compras', { proveedorId: 1, fechaPedido: '2026-12-01', detalles: [{ insumoId: 1, cantidadSolicitada: 10, costoUnitario: 5 }] }),
  endpoint('Purchases & production', 'Purchase details', 'GET', '/api/compras/1'),
  endpoint('Purchases & production', 'Purchase receipts', 'GET', '/api/compras/1/recepciones'),
  endpoint('Purchases & production', 'Receive purchase', 'POST', '/api/compras/1/recepciones', { almacenamientoId: 1, detalles: [{ insumoId: 1, cantidadRecibida: 10 }] }),
  endpoint('Purchases & production', 'Get product recipe', 'GET', '/api/produccion/recetas?productoId=1'),
  endpoint('Purchases & production', 'Save product recipe', 'PUT', '/api/produccion/recetas', { productoId: 1, insumos: [{ insumoId: 1, cantidadPorUnidad: 1 }] }),
  endpoint('Purchases & production', 'Production requirements', 'GET', '/api/produccion/requerimientos?productoId=1&cantidad=10'),
  endpoint('Purchases & production', 'List production orders', 'GET', '/api/produccion/ordenes'),
  endpoint('Purchases & production', 'Create production order', 'POST', '/api/produccion/ordenes', { productoId: 1, cantidadPlanificada: 10, almacenamientoId: 1 }),
  endpoint('Purchases & production', 'Production order details', 'GET', '/api/produccion/ordenes/1'),
  endpoint('Purchases & production', 'Start production order', 'POST', '/api/produccion/ordenes/1/iniciar', {}),
  endpoint('Purchases & production', 'Record ingredient consumption', 'POST', '/api/produccion/ordenes/1/consumos', { insumos: [{ insumoId: 1, cantidadUsada: 2 }] }),
  endpoint('Purchases & production', 'Finish production order', 'POST', '/api/produccion/ordenes/1/resultados', { cantidadProducida: 10, cantidadPerdida: 0, almacenamientoId: 1 }),
  endpoint('Inventory', 'Stock', 'GET', '/api/inventario/existencias'),
  endpoint('Inventory', 'Lots', 'GET', '/api/inventario/lotes'),
  endpoint('Inventory', 'Movements', 'GET', '/api/inventario/movimientos'),
  endpoint('Inventory', 'Select lots (FEFO)', 'GET', '/api/inventario/seleccion-lotes?formatoId=1&cantidad=5'),
  endpoint('Inventory', 'Adjust ingredient stock', 'POST', '/api/inventario/ajustes/insumo', { insumoId: 1, almacenamientoId: 1, cantidad: 1, motivo: 'Ajuste de prueba' }),
  endpoint('Inventory', 'Adjust product stock', 'POST', '/api/inventario/ajustes/producto', { loteId: 1, formatoId: 1, almacenamientoId: 1, cantidad: 1, motivo: 'Ajuste de prueba' }),
  endpoint('Inventory', 'Exclude lot', 'POST', '/api/inventario/lotes/1/excluir', { motivo: 'Control de calidad' }),
  endpoint('Inventory', 'Convert package formats', 'POST', '/api/inventario/conversiones', { loteId: 1, formatoOrigenId: 1, formatoDestinoId: 2, cantidadPaquetes: 1, almacenamientoId: 1 }),
  endpoint('Sales & customers', 'List sales', 'GET', '/api/ventas?pagina=1&tamano=20'),
  endpoint('Sales & customers', 'Create sale', 'POST', '/api/ventas', { clienteId: 1, tipo: 'mostrador', detalles: [{ loteId: 1, formatoId: 1, cantidadPaquetes: 1 }] }),
  endpoint('Sales & customers', 'Sale details', 'GET', '/api/ventas/1'),
  endpoint('Sales & customers', 'Confirm sale', 'POST', '/api/ventas/1/confirmar', { confirmarEntrega: true }),
  endpoint('Sales & customers', 'Payments', 'GET', '/api/ventas/1/pagos'),
  endpoint('Sales & customers', 'Register payment', 'POST', '/api/ventas/1/pagos', { importe: 10, medio: 'efectivo', estado: 'confirmado' }),
  endpoint('Sales & customers', 'Attach QR receipt URL', 'POST', '/api/ventas/1/pagos/1/comprobante', { imagenUrl: 'https://example.com/receipt.jpg' }),
  endpoint('Sales & customers', 'Review payment', 'POST', '/api/ventas/1/pagos/1/revision', { aprobar: true }),
  endpoint('Sales & customers', 'Digital receipt', 'GET', '/api/ventas/1/comprobante'),
  endpoint('Sales & customers', 'Customer credit', 'GET', '/api/clientes/1/credito'),
  endpoint('Sales & customers', 'Update customer credit', 'PUT', '/api/clientes/1/credito', { estado: 'activo', limite: 1000, plazoDias: 30 }),
  endpoint('Sales & customers', 'Customer balances', 'GET', '/api/clientes/1/saldos'),
  endpoint('Sales & customers', 'Promotions', 'GET', '/api/promociones?vigentes=true'),
  endpoint('Sales & customers', 'Create promotion', 'POST', '/api/promociones', { nombre: '', tipoDescuento: 'porcentaje', valorDescuento: 10, fechaInicio: '2026-12-01', fechaFin: '2026-12-31', combinable: false, productoIds: [1] }),
  endpoint('Sales & customers', 'Promotion details', 'GET', '/api/promociones/1'),
  endpoint('Sales & customers', 'Update promotion', 'PUT', '/api/promociones/1', { nombre: '', tipoDescuento: 'porcentaje', valorDescuento: 10, fechaInicio: '2026-12-01', fechaFin: '2026-12-31', combinable: false, estado: 'activa', productoIds: [1] }),
  endpoint('Sales & customers', 'Applicable promotions', 'GET', '/api/promociones/aplicables?productoId=1'),
  endpoint('Sales & customers', 'Promotion uses on sale', 'GET', '/api/ventas/1/promociones'),
  endpoint('Sales & customers', 'Returnable asset types', 'GET', '/api/activos/tipos'),
  endpoint('Sales & customers', 'Create asset type', 'POST', '/api/activos/tipos', { nombre: 'Botellón', valorReposicion: 35 }),
  endpoint('Sales & customers', 'Update asset type', 'PUT', '/api/activos/tipos/1', { nombre: 'Botellón', valorReposicion: 35, estado: 'activo' }),
  endpoint('Sales & customers', 'Asset loans', 'GET', '/api/activos/prestamos'),
  endpoint('Sales & customers', 'Create asset loan', 'POST', '/api/activos/prestamos', { clienteId: 1, tipoActivoId: 1, cantidad: 2, fechaEntrega: '2026-12-01', plazoDevolucion: '2026-12-15' }),
  endpoint('Sales & customers', 'Asset loan details', 'GET', '/api/activos/prestamos/1'),
  endpoint('Sales & customers', 'Loan returns', 'GET', '/api/activos/prestamos/1/devoluciones'),
  endpoint('Sales & customers', 'Record asset return', 'POST', '/api/activos/prestamos/1/devoluciones', { cantidad: 1, estadoActivo: 'bueno', entregaId: 1 }),
  endpoint('Sales & customers', 'Record replacement charge', 'POST', '/api/activos/prestamos/1/reposiciones', { cantidad: 1, importeUnitario: 35 }),
  endpoint('Sales & customers', 'Replacement charges', 'GET', '/api/activos/cargos?clienteId=1'),
  endpoint('Sales & customers', 'Pay replacement charge', 'POST', '/api/activos/cargos/1/pagos', { importe: 35, medio: 'efectivo' }),
  endpoint('Web orders & delivery', 'Web catalog', 'GET', '/api/pedidos/catalogo?disponibles=true'),
  endpoint('Web orders & delivery', 'Quote an order', 'POST', '/api/pedidos/cotizar', { modalidad: 'retiro', lineas: [{ formatoId: 1, cantidadPaquetes: 1 }] }),
  endpoint('Web orders & delivery', 'Create order draft', 'POST', '/api/pedidos', { modalidad: 'retiro', lineas: [{ formatoId: 1, cantidadPaquetes: 1 }] }),
  endpoint('Web orders & delivery', 'Get order', 'GET', '/api/pedidos/1'),
  endpoint('Web orders & delivery', 'Track own order', 'GET', '/api/pedidos/1/seguimiento'),
  endpoint('Web orders & delivery', 'Confirm order and reserve stock', 'POST', '/api/pedidos/1/confirmar', { promocionIds: [] }),
  endpoint('Web orders & delivery', 'Update order status', 'POST', '/api/pedidos/1/estado', { estado: 'en_preparacion' }),
  endpoint('Web orders & delivery', 'Cancel order', 'POST', '/api/pedidos/1/cancelar', { motivo: 'Solicitud del cliente' }),
  endpoint('Web orders & delivery', 'Record pickup', 'POST', '/api/pedidos/1/retiro', {}),
  endpoint('Web orders & delivery', 'Refund requests', 'GET', '/api/reembolsos?estado=pendiente'),
  endpoint('Web orders & delivery', 'Create refund', 'POST', '/api/reembolsos', { pagoId: 1, importe: 10, medio: 'transferencia' }),
  endpoint('Web orders & delivery', 'Review refund', 'POST', '/api/reembolsos/1/revision', { aprobar: true }),
  endpoint('Web orders & delivery', 'Coverage zones', 'GET', '/api/logistica/zonas'),
  endpoint('Web orders & delivery', 'Create coverage zone', 'POST', '/api/logistica/zonas', { nombre: '', limites: '[[[-68.15,-16.52],[-68.1,-16.52],[-68.1,-16.48],[-68.15,-16.52]]]', estado: 'activa' }),
  endpoint('Web orders & delivery', 'Update coverage zone', 'PUT', '/api/logistica/zonas/1', { nombre: '', limites: '[]', estado: 'activa' }),
  endpoint('Web orders & delivery', 'Create shipping tariff', 'POST', '/api/logistica/tarifas', { zonaId: 1, costo: 15, fechaInicio: '2026-01-01', estado: 'activa' }),
  endpoint('Web orders & delivery', 'Update shipping tariff', 'PUT', '/api/logistica/tarifas/1', { zonaId: 1, costo: 15, fechaInicio: '2026-01-01', estado: 'activa' }),
  endpoint('Web orders & delivery', 'Vehicles', 'GET', '/api/logistica/vehiculos'),
  endpoint('Web orders & delivery', 'Create vehicle', 'POST', '/api/logistica/vehiculos', { placa: '', marca: '', modelo: '', capacidadCarga: 500, estadoOperativo: 'operativo', vencimientoSoat: '2027-12-31' }),
  endpoint('Web orders & delivery', 'Update vehicle', 'PUT', '/api/logistica/vehiculos/1', { placa: '', marca: '', modelo: '', capacidadCarga: 500, estadoOperativo: 'operativo', vencimientoSoat: '2027-12-31' }),
  endpoint('Web orders & delivery', 'Drivers', 'GET', '/api/logistica/repartidores'),
  endpoint('Web orders & delivery', 'Create driver profile', 'POST', '/api/logistica/repartidores', { empleadoId: 1, licencia: '', estado: 'activo' }),
  endpoint('Web orders & delivery', 'Update driver profile', 'PUT', '/api/logistica/repartidores/1', { empleadoId: 1, licencia: '', estado: 'activo' }),
  endpoint('Web orders & delivery', 'Assign vehicle', 'POST', '/api/logistica/asignaciones', { vehiculoId: 1, repartidorId: 1, fechaInicio: '2026-12-01T08:00:00Z' }),
  endpoint('Web orders & delivery', 'Close vehicle assignment', 'POST', '/api/logistica/asignaciones/1/cerrar', {}),
  endpoint('Web orders & delivery', 'Create route', 'POST', '/api/logistica/recorridos', { asignacionId: 1, fecha: '2026-12-01', puntoSalida: 'Local', latitudSalida: -16.5, longitudSalida: -68.13 }),
  endpoint('Web orders & delivery', 'Assign orders to optimized route', 'POST', '/api/logistica/recorridos/1/pedidos', { pedidoIds: [1], optimizarOrden: true }),
  endpoint('Web orders & delivery', 'Route details', 'GET', '/api/logistica/recorridos/1'),
  endpoint('Web orders & delivery', 'Confirm route loading', 'POST', '/api/logistica/recorridos/1/carga', { lineas: [{ loteId: 1, formatoId: 1, cantidad: 1 }] }),
  endpoint('Web orders & delivery', 'Driver assigned deliveries', 'GET', '/api/reparto/entregas/mias'),
  endpoint('Web orders & delivery', 'Update delivery status', 'POST', '/api/reparto/entregas/1/estado', { estado: 'en_camino', observacion: '' }),
  endpoint('Web orders & delivery', 'Confirm delivery', 'POST', '/api/reparto/entregas/1/confirmar', { observacion: '' }),
  endpoint('Web orders & delivery', 'Register failed attempt', 'POST', '/api/reparto/entregas/1/fallida', { motivo: '' }),
  endpoint('Web orders & delivery', 'Resolve failed attempt', 'POST', '/api/reparto/entregas/1/resolver', { numeroIntento: 1, decision: 'reprogramar' }),
  endpoint('Web orders & delivery', 'Close route and reconcile load', 'POST', '/api/logistica/recorridos/1/cierre', { lineas: [{ loteId: 1, formatoId: 1, entregados: 1, retornados: 0, perdidos: 0 }] }),
  endpoint('Reports & system', 'Sales report', 'GET', '/api/reportes/ventas'),
  endpoint('Reports & system', 'Production report', 'GET', '/api/reportes/produccion'),
  endpoint('Reports & system', 'Inventory report', 'GET', '/api/reportes/inventario'),
  endpoint('Reports & system', 'Delivery report', 'GET', '/api/reportes/reparto'),
  endpoint('Reports & system', 'Accounts receivable report', 'GET', '/api/reportes/cobranza'),
  endpoint('Reports & system', 'Returnable assets report', 'GET', '/api/reportes/activos'),
  endpoint('Reports & system', 'Promotions report', 'GET', '/api/reportes/promociones'),
  endpoint('Reports & system', 'Expiry report', 'GET', '/api/reportes/vencimientos?dias=30'),
  endpoint('Reports & system', 'Inventory movement report', 'GET', '/api/reportes/movimientos'),
  endpoint('Reports & system', 'Purchases report', 'GET', '/api/reportes/compras'),
  endpoint('Reports & system', 'Top sellers report', 'GET', '/api/reportes/mas-vendidos?ordenarPor=unidades&limite=20'),
  endpoint('Reports & system', 'Cancellation & refund report', 'GET', '/api/reportes/cancelaciones'),
  endpoint('Reports & system', 'Export report to XLSX', 'GET', '/api/reportes/ventas/exportar'),
  endpoint('Reports & system', 'Dashboard indicators', 'GET', '/api/panel'),
  endpoint('Reports & system', 'List alerts', 'GET', '/api/alertas'),
  endpoint('Reports & system', 'Generate alerts', 'POST', '/api/alertas/generar', {}),
  endpoint('Reports & system', 'Attend alert', 'POST', '/api/alertas/1/atender', { observacion: 'Revisado' }),
  endpoint('Reports & system', 'Notification queue', 'GET', '/api/notificaciones?estado=pendiente'),
  endpoint('Reports & system', 'Retry notification', 'POST', '/api/notificaciones/1/reintentar', {}),
  endpoint('Reports & system', 'Retry receipt delivery', 'POST', '/api/notificaciones/comprobantes/1/reintentar', {}),
  endpoint('Reports & system', 'Audit log', 'GET', '/api/auditoria?pagina=1&tamano=20'),
  endpoint('Reports & system', 'Audited entity types', 'GET', '/api/auditoria/entidades'),
]

const GRUPOS = ['All operations', ...new Set(ENDPOINTS.map((item) => item.grupo))]

export default function ApiWorkspace({ sesion, grupoInicial = GRUPOS[0] }) {
  const [grupo, setGrupo] = useState(grupoInicial)
  const inicial = grupoInicial === 'All operations' ? ENDPOINTS[0] : ENDPOINTS.find((item) => item.grupo === grupoInicial) ?? ENDPOINTS[0]
  const [seleccion, setSeleccion] = useState(inicial)
  const [ruta, setRuta] = useState(seleccion.ruta)
  const [cuerpo, setCuerpo] = useState(() => JSON.stringify(seleccion.cuerpo ?? {}, null, 2))
  const [resultado, setResultado] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const elementos = useMemo(() => ENDPOINTS.filter((x) => (grupo === 'All operations' || x.grupo === grupo) && x.titulo.toLowerCase().includes(busqueda.toLowerCase())), [grupo, busqueda])

  function elegir(item) {
    setSeleccion(item)
    setRuta(item.ruta)
    setCuerpo(JSON.stringify(item.cuerpo ?? {}, null, 2))
    setResultado(null)
    setError('')
  }

  function elegirGrupo(item) {
    setGrupo(item)
    const first = ENDPOINTS.find((operation) => item === 'All operations' || operation.grupo === item)
    if (first) elegir(first)
  }

  async function ejecutar() {
    setCargando(true); setError(''); setResultado(null)
    try {
      const payload = ['GET', 'HEAD'].includes(seleccion.metodo) ? undefined : JSON.parse(cuerpo || '{}')
      const response = await api.ejecutar(seleccion.metodo, ruta, payload, sesion)
      if (response?.archivo) {
        const url = URL.createObjectURL(response.archivo)
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = response.nombre; anchor.click(); URL.revokeObjectURL(url)
        setResultado({ download: response.nombre })
      } else setResultado(response)
    } catch (exception) {
      setError(exception instanceof SyntaxError ? 'The JSON body is invalid.' : exception.message)
      setResultado(exception.cuerpo ?? null)
    } finally { setCargando(false) }
  }

  return (
    <div className="pila api-workspace">
      <div className="pagina"><div><h1 className="pagina__titulo">API workspace</h1><p className="pagina__desc">Browse and run the API operations from one place. Requests use the signed-in account headers.</p></div><span className="etiqueta etiqueta--info">{ENDPOINTS.length} operations</span></div>
      <div className="api-workspace__layout">
        <Tarjeta titulo="Operations" descripcion="Choose a domain and endpoint.">
          <div className="pila pila--chica">
            <input className="entrada" placeholder="Search endpoints" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} />
            <div className="api-workspace__groups">{GRUPOS.map((item) => <button key={item} className={`boton ${item === grupo ? 'boton--primario' : 'boton--secundario'}`} onClick={() => elegirGrupo(item)}>{item}</button>)}</div>
            <div className="api-workspace__endpoints">{elementos.map((item) => <button key={`${item.metodo}-${item.ruta}`} className={`api-operation ${item.ruta === seleccion.ruta && item.titulo === seleccion.titulo ? 'api-operation--active' : ''}`} onClick={() => elegir(item)}><span className={`api-method api-method--${item.metodo.toLowerCase()}`}>{item.metodo}</span><span>{item.titulo}</span></button>)}</div>
          </div>
        </Tarjeta>
        <div className="pila">
          <Tarjeta titulo={seleccion.titulo} descripcion="Edit the route or JSON body when you need a different record or payload.">
            <div className="pila pila--chica">
              <label className="campo"><span className="campo__etiqueta">Request path</span><input className="entrada mono" value={ruta} onChange={(event) => setRuta(event.target.value)} /></label>
              {!['GET', 'HEAD'].includes(seleccion.metodo) && <label className="campo"><span className="campo__etiqueta">JSON body</span><textarea className="entrada entrada--area mono api-workspace__body" value={cuerpo} onChange={(event) => setCuerpo(event.target.value)} /></label>}
              <div className="fila"><Boton variante="primario" onClick={ejecutar} disabled={cargando}>{cargando ? 'Sending…' : `Send ${seleccion.metodo}`}</Boton><span className="texto-suave texto-pequeno">{sesion ? `${sesion.tipo} · ${sesion.id}` : 'No actor header'}</span></div>
              {error && <Alerta tono="error">{error}</Alerta>}
            </div>
          </Tarjeta>
          <Tarjeta titulo="Response" descripcion="API response or download status.">
            {resultado === null ? <p className="texto-suave texto-pequeno">No request sent yet.</p> : <pre className="api-workspace__response">{resultado?.download ? `Downloaded ${resultado.download}` : JSON.stringify(resultado, null, 2)}</pre>}
          </Tarjeta>
        </div>
      </div>
    </div>
  )
}
