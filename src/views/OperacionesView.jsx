import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { puede } from '../session'
import { Alerta, Boton, Campo, Cargando, Entrada, Estado, Icono, Modal, Tabla, Tarjeta, Vacio } from '../ui'
import {
  DetalleCompraModal,
  DetalleOrdenModal,
  DetallePedidoModal,
  DetalleVentaModal,
  FormatosModal,
  FormModal,
} from './OperacionesModals'

const REPORTES_EXPORTABLES = new Set([
  'reparto', 'cobranza', 'activos', 'promociones', 'vencimientos', 'movimientos', 'compras', 'mas-vendidos', 'cancelaciones',
])

const PANTALLAS = {
  Inventory: [
    {
      id: 'productos', titulo: 'Productos', descripcion: 'Catálogo comercial, formatos, precios e imágenes.',
      ruta: '/api/productos?pagina=1&tamano=50', permiso: 'productos.leer',
      columnas: [['nombre', 'Producto'], ['categoria', 'Categoría'], ['precio', 'Precio'], ['disponible', 'Disponible'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nuevo producto', ruta: '/api/productos', permiso: 'productos.crear',
        campos: [
          ['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['categoria', 'Categoría'],
          ['presentacion', 'Presentación'], ['unidadVenta', 'Unidad de venta'], ['pesoUnitario', 'Peso por unidad', 'number'],
          ['precio', 'Precio', 'number'], ['imagenUrl', 'URL de imagen'], ['nivelMinimo', 'Nivel mínimo', 'number'],
          ['sujetoVencimiento', 'Sujeto a vencimiento', 'bool'], ['esRetornable', 'Es retornable', 'bool'],
        ],
      },
      edicion: {
        titulo: 'Editar producto', permiso: 'productos.actualizar', rutaId: (r) => `/api/productos/${r.productoId}`,
        campos: [
          ['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['categoria', 'Categoría'],
          ['presentacion', 'Presentación'], ['unidadVenta', 'Unidad de venta'], ['pesoUnitario', 'Peso por unidad', 'number'],
          ['precio', 'Precio', 'number'], ['imagenUrl', 'URL de imagen'], ['nivelMinimo', 'Nivel mínimo', 'number'],
          ['sujetoVencimiento', 'Sujeto a vencimiento', 'bool'], ['esRetornable', 'Es retornable', 'bool'],
          ['estado', 'Estado', 'select', ['activo', 'inactivo']],
        ],
      },
    },
    {
      id: 'insumos', titulo: 'Insumos', descripcion: 'Materias primas, costos promedio y niveles mínimos.',
      ruta: '/api/insumos?pagina=1&tamano=50', permiso: 'insumos.leer',
      columnas: [['nombre', 'Insumo'], ['unidadMedida', 'Unidad'], ['existenciaTotal', 'Existencia'], ['nivelMinimo', 'Mínimo'], ['estado', 'Estado']],
      alta: {
        titulo: 'Registrar insumo', ruta: '/api/insumos', permiso: 'insumos.crear',
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['imagenUrl', 'URL de imagen'], ['unidadMedida', 'Unidad de medida'], ['nivelMinimo', 'Nivel mínimo', 'number'], ['almacenamientoIds', 'IDs de almacenes (coma)']],
      },
      edicion: {
        titulo: 'Editar insumo', permiso: 'insumos.actualizar', rutaId: (r) => `/api/insumos/${r.insumoId}`,
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['imagenUrl', 'URL de imagen'], ['unidadMedida', 'Unidad de medida'], ['nivelMinimo', 'Nivel mínimo', 'number'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
    },
    {
      id: 'existencias', titulo: 'Existencias', descripcion: 'Stock físico y disponible por almacén y lote.',
      ruta: '/api/inventario/existencias', permiso: 'inventario.leer',
      columnas: [['producto', 'Producto'], ['formato', 'Formato'], ['codigoLote', 'Lote'], ['almacen', 'Almacén'], ['cantidadFisica', 'Físico'], ['cantidadReservada', 'Reservado'], ['disponible', 'Disponible']],
    },
    {
      id: 'lotes', titulo: 'Lotes', descripcion: 'Lotes de producto, vencimientos y estado de calidad.',
      ruta: '/api/inventario/lotes', permiso: 'inventario.leer',
      columnas: [['codigoLote', 'Lote'], ['producto', 'Producto'], ['fechaElaboracion', 'Elaboración'], ['fechaVencimiento', 'Vencimiento'], ['disponible', 'Disponible'], ['estado', 'Estado']],
    },
    {
      id: 'movimientos', titulo: 'Movimientos', descripcion: 'Entradas, salidas, traslados, ajustes y pérdidas.',
      ruta: '/api/inventario/movimientos?pagina=1&tamano=50', permiso: 'inventario.leer',
      columnas: [['tipo', 'Tipo'], ['fechaHora', 'Fecha'], ['producto', 'Producto'], ['insumo', 'Insumo'], ['cantidad', 'Cantidad'], ['motivo', 'Motivo']],
    },
    {
      id: 'almacenes', titulo: 'Almacenes', descripcion: 'Ubicaciones de almacenamiento de producto e insumos.',
      ruta: '/api/almacenes', permiso: 'almacenes.leer',
      columnas: [['almacenamientoId', 'ID'], ['nombre', 'Almacén'], ['tipo', 'Tipo'], ['direccionReferencia', 'Dirección'], ['capacidad', 'Capacidad'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nuevo almacén', ruta: '/api/almacenes', permiso: 'almacenes.crear',
        campos: [['nombre', 'Nombre'], ['tipo', 'Tipo'], ['descripcion', 'Descripción'], ['direccionReferencia', 'Dirección referencia'], ['capacidad', 'Capacidad', 'number']],
      },
      edicion: {
        titulo: 'Editar almacén', permiso: 'almacenes.actualizar', rutaId: (r) => `/api/almacenes/${r.almacenamientoId}`,
        campos: [['nombre', 'Nombre'], ['tipo', 'Tipo'], ['descripcion', 'Descripción'], ['direccionReferencia', 'Dirección referencia'], ['capacidad', 'Capacidad', 'number'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
    },
  ],
  'Purchases & production': [
    {
      id: 'compras', titulo: 'Órdenes de compra', descripcion: 'Solicitudes a proveedores y recepción parcial o total.',
      ruta: '/api/compras?pagina=1&tamano=50', permiso: 'compras.leer',
      columnas: [['pedidoId', 'Compra'], ['proveedor', 'Proveedor'], ['fechaPedido', 'Fecha'], ['estado', 'Estado'], ['importe', 'Total']],
      alta: {
        titulo: 'Nueva compra', ruta: '/api/compras', permiso: 'compras.crear',
        campos: [['proveedorId', 'Proveedor ID', 'number'], ['fechaPedido', 'Fecha', 'date'], ['fechaRecepcionEsperada', 'Recepción esperada', 'date'], ['observaciones', 'Observaciones', 'textarea'], ['lineas', 'Líneas (insumoId,cantidad,costo); una por línea', 'textarea']],
      },
    },
    {
      id: 'produccion', titulo: 'Órdenes de producción', descripcion: 'Planificación, consumo de insumos y resultados por lote.',
      ruta: '/api/produccion/ordenes', permiso: 'produccion.leer',
      columnas: [['ordenId', 'Orden'], ['producto', 'Producto'], ['cantidadPlanificada', 'Planificadas'], ['estado', 'Estado'], ['fechaCreacion', 'Creada']],
      alta: {
        titulo: 'Nueva orden de producción', ruta: '/api/produccion/ordenes', permiso: 'produccion.crear',
        campos: [['productoId', 'Producto ID', 'number'], ['cantidadPlanificada', 'Cantidad planificada', 'number'], ['observaciones', 'Observaciones', 'textarea']],
      },
    },
    { id: 'recetas', titulo: 'Recetas', descripcion: 'Insumos y cantidades requeridas por producto.', ruta: null, permiso: 'produccion.leer' },
    {
      id: 'proveedores', titulo: 'Proveedores', descripcion: 'Directorio y datos de contacto de proveedores.',
      ruta: '/api/proveedores?pagina=1&tamano=50', permiso: 'proveedores.leer',
      columnas: [['razonSocial', 'Proveedor'], ['nit', 'NIT'], ['nombreContacto', 'Contacto'], ['telefonos', 'Teléfonos'], ['correo', 'Correo'], ['estado', 'Estado']],
      alta: {
        titulo: 'Registrar proveedor', ruta: '/api/proveedores', permiso: 'proveedores.crear',
        campos: [['razonSocial', 'Razón social'], ['nit', 'NIT'], ['direccion', 'Dirección'], ['nombreContacto', 'Contacto'], ['correo', 'Correo'], ['telefonos', 'Teléfonos (coma)']],
      },
      edicion: {
        titulo: 'Editar proveedor', permiso: 'proveedores.actualizar', rutaId: (r) => `/api/proveedores/${r.proveedorId}`,
        campos: [['razonSocial', 'Razón social'], ['nit', 'NIT'], ['direccion', 'Dirección'], ['nombreContacto', 'Contacto'], ['correo', 'Correo'], ['telefonos', 'Teléfonos (coma)'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
    },
  ],
  'Sales & customers': [
    {
      id: 'ventas', titulo: 'Ventas', descripcion: 'Ventas de mostrador y pedidos, cobros y comprobantes.',
      ruta: '/api/ventas?pagina=1&tamano=50', permiso: 'ventas.leer',
      columnas: [['ventaId', 'Venta'], ['cliente', 'Cliente'], ['fecha', 'Fecha'], ['total', 'Total'], ['saldo', 'Saldo'], ['estado', 'Estado'], ['estadoPago', 'Pago']],
      alta: {
        titulo: 'Nueva venta directa', ruta: '/api/ventas', permiso: 'ventas.crear',
        campos: [['clienteId', 'Cliente ID', 'number'], ['tipo', 'Tipo', 'select', ['contado', 'credito']], ['costoEnvio', 'Costo envío', 'number'], ['descuentoTotal', 'Descuento total', 'number'], ['ventaLineas', 'Líneas (loteId,formatoId,almacenamientoId,cant,precio,desc)', 'textarea']],
      },
    },
    {
      id: 'promociones', titulo: 'Promociones', descripcion: 'Reglas vigentes y descuentos aplicados.',
      ruta: '/api/promociones', permiso: 'promociones.leer',
      columnas: [['nombre', 'Promoción'], ['tipoDescuento', 'Descuento'], ['valorDescuento', 'Valor'], ['fechaInicio', 'Desde'], ['fechaFin', 'Hasta'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nueva promoción', ruta: '/api/promociones', permiso: 'promociones.crear',
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['tipoDescuento', 'Tipo', 'select', ['porcentaje', 'monto_fijo']], ['valorDescuento', 'Valor', 'number'], ['condiciones', 'Condiciones'], ['fechaInicio', 'Inicio', 'date'], ['fechaFin', 'Fin', 'date'], ['combinable', 'Combinable', 'bool'], ['productoIds', 'IDs de productos (coma)']],
      },
      edicion: {
        titulo: 'Editar promoción', permiso: 'promociones.actualizar', rutaId: (r) => `/api/promociones/${r.promocionId}`,
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción', 'textarea'], ['tipoDescuento', 'Tipo', 'select', ['porcentaje', 'monto_fijo']], ['valorDescuento', 'Valor', 'number'], ['condiciones', 'Condiciones'], ['fechaInicio', 'Inicio', 'date'], ['fechaFin', 'Fin', 'date'], ['combinable', 'Combinable', 'bool'], ['estado', 'Estado', 'select', ['activa', 'inactiva']], ['productoIds', 'IDs de productos (coma)']],
      },
    },
    {
      id: 'activos', titulo: 'Préstamos de activos', descripcion: 'Botellones y dispensers prestados, devoluciones y reposición.',
      ruta: '/api/activos/prestamos?pagina=1&tamano=50', permiso: 'activos.leer',
      columnas: [['prestamoId', 'Préstamo'], ['cliente', 'Cliente'], ['tipoActivo', 'Activo'], ['cantidad', 'Entregados'], ['pendiente', 'Pendiente'], ['fechaEntrega', 'Fecha'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nuevo préstamo', ruta: '/api/activos/prestamos', permiso: 'activos.prestar',
        campos: [['clienteId', 'Cliente ID', 'number'], ['tipoActivoId', 'Tipo activo ID', 'number'], ['cantidad', 'Cantidad', 'number'], ['fechaEntrega', 'Fecha entrega', 'date'], ['plazoDevolucion', 'Plazo devolución', 'date']],
      },
    },
    {
      id: 'tipos_activo', titulo: 'Tipos de activo', descripcion: 'Catálogo de activos prestables y valor de reposición.',
      ruta: '/api/activos/tipos', permiso: 'activos.leer',
      columnas: [['tipoActivoId', 'ID'], ['nombre', 'Nombre'], ['valorReposicion', 'Valor reposición'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nuevo tipo de activo', ruta: '/api/activos/tipos', permiso: 'activos.reponer',
        campos: [['nombre', 'Nombre'], ['valorReposicion', 'Valor reposición', 'number']],
      },
      edicion: {
        titulo: 'Editar tipo de activo', permiso: 'activos.reponer', rutaId: (r) => `/api/activos/tipos/${r.tipoActivoId}`,
        campos: [['nombre', 'Nombre'], ['valorReposicion', 'Valor reposición', 'number'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
    },
    {
      id: 'cargos_activos', titulo: 'Cargos de reposición', descripcion: 'Cobro de cargos generados por activos no devueltos.',
      ruta: '/api/activos/cargos?pagina=1&tamano=50', permiso: 'activos.leer',
      columnas: [['cargoId', 'Cargo'], ['cliente', 'Cliente'], ['importe', 'Importe'], ['saldo', 'Saldo'], ['estado', 'Estado']],
    },
    { id: 'credito', titulo: 'Crédito y saldos', descripcion: 'Límites, plazos y cuentas pendientes por cliente.', ruta: null, permiso: 'credito.leer' },
  ],
  'Web orders & delivery': [
    { id: 'pedidos', titulo: 'Pedidos web', descripcion: 'Búsqueda y gestión de pedidos, estados, retiro y cancelación.', ruta: null, permiso: 'pedidos.gestionar' },
    {
      id: 'reembolsos', titulo: 'Reembolsos', descripcion: 'Solicitudes y revisión de reembolsos por pedidos cancelados.',
      ruta: '/api/reembolsos', permiso: 'reportes.leer',
      columnas: [['reembolsoId', 'Reembolso'], ['pedidoClienteId', 'Pedido'], ['importe', 'Importe'], ['medio', 'Medio'], ['estado', 'Estado']],
      alta: {
        titulo: 'Solicitar reembolso', ruta: '/api/reembolsos', permiso: 'pedidos.gestionar',
        campos: [['pagoId', 'Pago ID', 'number'], ['importe', 'Importe', 'number'], ['medio', 'Medio', 'select', ['efectivo', 'transferencia', 'qr']]],
      },
    },
    {
      id: 'zonas', titulo: 'Zonas y tarifas', descripcion: 'Cobertura geográfica y costos de envío vigentes.',
      ruta: '/api/logistica/zonas', permiso: 'logistica.leer',
      columnas: [['zonaId', 'Zona'], ['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['estado', 'Estado']],
      alta: {
        titulo: 'Nueva zona', ruta: '/api/logistica/zonas', permiso: 'logistica.gestionar',
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['limites', 'Límites (geo/texto)'], ['estado', 'Estado', 'select', ['activa', 'inactiva']]],
      },
      edicion: {
        titulo: 'Editar zona', permiso: 'logistica.gestionar', rutaId: (r) => `/api/logistica/zonas/${r.zonaId}`,
        campos: [['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['limites', 'Límites'], ['estado', 'Estado', 'select', ['activa', 'inactiva']]],
      },
    },
    {
      id: 'flota', titulo: 'Flota', descripcion: 'Vehículos, SOAT y asignaciones a repartidores.',
      ruta: '/api/logistica/vehiculos', permiso: 'logistica.leer',
      columnas: [['vehiculoId', 'ID'], ['placa', 'Placa'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['capacidadCarga', 'Capacidad'], ['estadoOperativo', 'Estado'], ['vencimientoSoat', 'SOAT']],
      alta: {
        titulo: 'Nuevo vehículo', ruta: '/api/logistica/vehiculos', permiso: 'logistica.gestionar',
        campos: [['placa', 'Placa'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['capacidadCarga', 'Capacidad carga', 'number'], ['estadoOperativo', 'Estado', 'select', ['operativo', 'mantenimiento', 'inactivo']], ['vencimientoSoat', 'Vencimiento SOAT', 'date']],
      },
      edicion: {
        titulo: 'Editar vehículo', permiso: 'logistica.gestionar', rutaId: (r) => `/api/logistica/vehiculos/${r.vehiculoId}`,
        campos: [['placa', 'Placa'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['capacidadCarga', 'Capacidad carga', 'number'], ['estadoOperativo', 'Estado', 'select', ['operativo', 'mantenimiento', 'inactivo']], ['vencimientoSoat', 'Vencimiento SOAT', 'date']],
      },
    },
    {
      id: 'repartidores', titulo: 'Repartidores', descripcion: 'Repartidores habilitados y asignaciones de vehículo.',
      ruta: '/api/logistica/repartidores', permiso: 'logistica.leer',
      columnas: [['repartidorId', 'ID'], ['empleado', 'Empleado'], ['licencia', 'Licencia'], ['estado', 'Estado']],
      alta: {
        titulo: 'Registrar repartidor', ruta: '/api/logistica/repartidores', permiso: 'logistica.gestionar',
        campos: [['empleadoId', 'Empleado ID', 'number'], ['licencia', 'Licencia'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
      edicion: {
        titulo: 'Editar repartidor', permiso: 'logistica.gestionar', rutaId: (r) => `/api/logistica/repartidores/${r.repartidorId}`,
        campos: [['empleadoId', 'Empleado ID', 'number'], ['licencia', 'Licencia'], ['estado', 'Estado', 'select', ['activo', 'inactivo']]],
      },
    },
    {
      id: 'recorridos', titulo: 'Recorridos', descripcion: 'Planificación, carga, ruta y cierre de recorridos.',
      ruta: '/api/reportes/reparto', permiso: 'logistica.leer',
      columnas: [['recorridoId', 'Recorrido'], ['repartidor', 'Repartidor'], ['placa', 'Vehículo'], ['estado', 'Estado'], ['distanciaEstimada', 'Distancia']],
      alta: {
        titulo: 'Nuevo recorrido', ruta: '/api/logistica/recorridos', permiso: 'reparto.ejecutar',
        campos: [['asignacionId', 'Asignación ID', 'number'], ['fecha', 'Fecha', 'date'], ['puntoSalida', 'Punto de salida'], ['latitudSalida', 'Latitud salida', 'number'], ['longitudSalida', 'Longitud salida', 'number']],
      },
    },
    {
      id: 'entregas', titulo: 'Mis entregas', descripcion: 'Entregas asignadas al repartidor en sesión.',
      ruta: '/api/reparto/entregas/mias', permiso: 'reparto.ejecutar',
      columnas: [['entregaId', 'Entrega'], ['pedidoClienteId', 'Pedido'], ['cliente', 'Cliente'], ['direccion', 'Dirección'], ['estado', 'Estado']],
    },
    {
      id: 'notificaciones', titulo: 'Notificaciones', descripcion: 'Estado de avisos al cliente y comprobantes enviados.',
      ruta: '/api/notificaciones', permiso: 'notificaciones.gestionar',
      columnas: [['tipoRegistro', 'Tipo'], ['tipo', 'Notificación'], ['destino', 'Destino'], ['resultado', 'Resultado'], ['intentos', 'Intentos']],
    },
  ],
  'Reports & system': [
    { id: 'panel', titulo: 'Panel', descripcion: 'Ventas de hoy, pedidos pendientes, entregas y alertas.', ruta: '/api/panel', permiso: 'panel.leer' },
    { id: 'ventas', titulo: 'Ventas', descripcion: 'Resultados comerciales y cobros por período.', ruta: '/api/reportes/ventas', permiso: 'reportes.leer' },
    { id: 'produccion', titulo: 'Producción', descripcion: 'Órdenes, costos y ganancia bruta.', ruta: '/api/reportes/produccion', permiso: 'reportes.leer' },
    { id: 'inventario', titulo: 'Inventario', descripcion: 'Existencias de insumos y producto terminado.', ruta: '/api/reportes/inventario', permiso: 'reportes.leer' },
    { id: 'vencimientos', titulo: 'Vencimientos', descripcion: 'Lotes próximos a vencer y vencidos.', ruta: '/api/reportes/vencimientos?dias=30', permiso: 'reportes.leer' },
    { id: 'cobranza', titulo: 'Cobranza', descripcion: 'Saldos y cuentas por cobrar.', ruta: '/api/reportes/cobranza', permiso: 'reportes.leer' },
    { id: 'reparto', titulo: 'Reparto', descripcion: 'Entregas, intentos fallidos y conciliación.', ruta: '/api/reportes/reparto', permiso: 'reportes.leer' },
    { id: 'activos', titulo: 'Activos', descripcion: 'Préstamos vigentes, devoluciones y reposiciones.', ruta: '/api/reportes/activos', permiso: 'reportes.leer' },
    { id: 'promociones', titulo: 'Promociones', descripcion: 'Descuentos aplicados por promoción.', ruta: '/api/reportes/promociones', permiso: 'reportes.leer' },
    { id: 'movimientos', titulo: 'Movimientos', descripcion: 'Movimientos por producto o insumo.', ruta: '/api/reportes/movimientos', permiso: 'reportes.leer' },
    { id: 'compras', titulo: 'Compras', descripcion: 'Compras a proveedores por período.', ruta: '/api/reportes/compras', permiso: 'reportes.leer' },
    { id: 'mas-vendidos', titulo: 'Más vendidos', descripcion: 'Ranking de productos más vendidos.', ruta: '/api/reportes/mas-vendidos', permiso: 'reportes.leer' },
    { id: 'cancelaciones', titulo: 'Cancelaciones', descripcion: 'Pedidos cancelados y reembolsos.', ruta: '/api/reportes/cancelaciones', permiso: 'reportes.leer' },
    {
      id: 'alertas', titulo: 'Alertas', descripcion: 'Incidencias de stock, vencimientos y entregas.',
      ruta: '/api/alertas', permiso: 'alertas.leer',
      columnas: [['alertaId', 'ID'], ['tipo', 'Alerta'], ['fechaGeneracion', 'Fecha'], ['estado', 'Estado'], ['observacion', 'Detalle']],
    },
    {
      id: 'auditoria', titulo: 'Auditoría', descripcion: 'Actividad registrada por el sistema.',
      ruta: '/api/auditoria?pagina=1&tamano=50', permiso: 'auditoria.leer',
      columnas: [['fechaHora', 'Fecha'], ['entidad', 'Entidad'], ['operacion', 'Operación'], ['empleadoId', 'Empleado'], ['clienteId', 'Cliente']],
    },
  ],
}

const fmt = (value) => {
  if (value == null || value === '') return '—'
  if (Array.isArray(value)) return value.every((x) => typeof x !== 'object') ? value.join(', ') || '—' : `${value.length} registros`
  if (typeof value === 'object') return JSON.stringify(value)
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
  return (
    <div className="rejilla rejilla--4" style={{ marginBottom: 14 }}>
      {entries.map(([key, value]) => (
        <div className="stat" key={key}>
          <span className="stat__etiqueta">{key.replaceAll(/([A-Z])/g, ' $1')}</span>
          <strong className="stat__valor">{fmt(value)}</strong>
        </div>
      ))}
    </div>
  )
}

export default function OperacionesView({ sesion, grupo }) {
  const pages = PANTALLAS[grupo] ?? PANTALLAS.Inventory
  const [activeId, setActiveId] = useState(pages[0].id)
  const page = pages.find((item) => item.id === activeId) ?? pages[0]

  const [resultado, setResultado] = useState({ ruta: null, data: null, error: '', cargando: false })
  const [refresh, setRefresh] = useState(0)
  const [notice, setNotice] = useState('')
  const [modalConfig, setModalConfig] = useState(null)
  const [modalFormatos, setModalFormatos] = useState(null)
  const [modalVentaId, setModalVentaId] = useState(null)
  const [modalCompraId, setModalCompraId] = useState(null)
  const [modalOrdenId, setModalOrdenId] = useState(null)
  const [modalPedidoId, setModalPedidoId] = useState(null)
  const [recorridoModal, setRecorridoModal] = useState(null)

  // Interactive selectors for recetas, credito, pedidos
  const [recetaProdId, setRecetaProdId] = useState('1')
  const [recetaReqCant, setRecetaReqCant] = useState('10')
  const [recetaReq, setRecetaReq] = useState(null)
  const [creditoCliId, setCreditoCliId] = useState('1')
  const [creditoData, setCreditoData] = useState(null)
  const [pedidoLookupId, setPedidoLookupId] = useState('')
  const [pedidoQuery, setPedidoQuery] = useState('')

  const effectiveRuta = useMemo(() => {
    if (page.id === 'recetas') return `/api/productos/${Number(recetaProdId) || 1}/receta`
    if (page.id === 'credito') return `/api/clientes/${Number(creditoCliId) || 1}/saldos`
    if (page.id === 'pedidos') {
      return pedidoQuery.trim().length >= 2
        ? `/api/busqueda?tipos=pedidos&texto=${encodeURIComponent(pedidoQuery.trim())}`
        : '/api/reportes/reparto'
    }
    return page.ruta
  }, [page.id, page.ruta, recetaProdId, creditoCliId, pedidoQuery])

  const loading = effectiveRuta ? (resultado.ruta !== effectiveRuta || resultado.cargando) : false
  const data = resultado.ruta === effectiveRuta ? resultado.data : null
  const error = resultado.ruta === effectiveRuta ? resultado.error : ''

  useEffect(() => {
    if (!effectiveRuta) return
    let active = true
    setResultado((prev) => ({ ...prev, cargando: true, error: '' }))
    api.ejecutar('GET', effectiveRuta, undefined, sesion)
      .then((result) => { if (active) setResultado({ ruta: effectiveRuta, data: result, error: '', cargando: false }) })
      .catch((e) => { if (active) setResultado({ ruta: effectiveRuta, data: null, error: e.message, cargando: false }) })

    if (page.id === 'credito') {
      api.ejecutar('GET', `/api/clientes/${Number(creditoCliId) || 1}/credito`, undefined, sesion)
        .then((c) => { if (active) setCreditoData(c) })
        .catch(() => { if (active) setCreditoData(null) })
    }
    return () => { active = false }
  }, [effectiveRuta, page.id, creditoCliId, refresh, sesion])

  const rows = useMemo(() => arrayData(data), [data])

  function ok(msg) {
    setModalConfig(null)
    if (msg) setNotice(msg)
    setRefresh((n) => n + 1)
  }

  async function simplePost(ruta, body, msg) {
    try {
      await api.ejecutar('POST', ruta, body, sesion)
      ok(msg)
    } catch (e) {
      setResultado((prev) => ({ ...prev, ruta: effectiveRuta, error: e.message }))
    }
  }

  async function cargarRecetaReq() {
    try {
      const r = await api.ejecutar('GET', `/api/produccion/requerimientos?productoId=${Number(recetaProdId) || 1}&cantidad=${Number(recetaReqCant) || 1}`, undefined, sesion)
      setRecetaReq(Array.isArray(r) ? r : r?.items ?? [])
    } catch (e) { setResultado((prev) => ({ ...prev, ruta: effectiveRuta, error: e.message })) }
  }

  async function exportar() {
    try {
      const file = await api.ejecutar('GET', `/api/reportes/${page.id}/exportar`, undefined, sesion)
      if (file?.archivo) {
        const url = URL.createObjectURL(file.archivo)
        const a = document.createElement('a'); a.href = url; a.download = file.nombre; a.click()
        URL.revokeObjectURL(url)
      }
    } catch (e) { setResultado((prev) => ({ ...prev, ruta: effectiveRuta, error: e.message })) }
  }

  function abrirEdicion(row) {
    if (!page.edicion) return
    setModalConfig({ ...page.edicion, metodo: 'PUT', ruta: page.edicion.rutaId(row), inicial: row })
  }

  function renderToolbarExtra() {
    if (page.id === 'existencias') {
      return (
        <>
          {puede(sesion, 'inventario.ajustar') && (
            <>
              <Boton variante="secundario" onClick={() => setModalConfig({
                titulo: 'Ajustar insumo', ruta: '/api/inventario/ajustes/insumo',
                campos: [['insumoId', 'Insumo ID', 'number'], ['almacenamientoId', 'Almacén ID', 'number'], ['cantidadResultante', 'Cantidad resultante', 'number'], ['motivo', 'Motivo', 'textarea']],
              })}>Ajustar insumo</Boton>
              <Boton variante="secundario" onClick={() => setModalConfig({
                titulo: 'Ajustar producto', ruta: '/api/inventario/ajustes/producto',
                campos: [['loteId', 'Lote ID', 'number'], ['formatoId', 'Formato ID', 'number'], ['almacenamientoId', 'Almacén ID', 'number'], ['cantidadResultante', 'Cantidad resultante', 'number'], ['motivo', 'Motivo', 'textarea']],
              })}>Ajustar producto</Boton>
            </>
          )}
          {puede(sesion, 'inventario.convertir') && (
            <Boton variante="secundario" onClick={() => setModalConfig({
              titulo: 'Convertir formato', ruta: '/api/inventario/conversiones',
              campos: [['loteId', 'Lote ID', 'number'], ['formatoOrigenId', 'Formato origen ID', 'number'], ['formatoDestinoId', 'Formato destino ID', 'number'], ['almacenamientoId', 'Almacén ID', 'number'], ['cantidadPaquetes', 'Paquetes origen', 'number']],
            })}>Convertir formato</Boton>
          )}
        </>
      )
    }
    if (page.id === 'zonas' && puede(sesion, 'logistica.gestionar')) {
      return (
        <Boton variante="secundario" onClick={() => setModalConfig({
          titulo: 'Nueva tarifa de envío', ruta: '/api/logistica/tarifas',
          campos: [['zonaId', 'Zona ID', 'number'], ['costo', 'Costo', 'number'], ['fechaInicio', 'Inicio', 'date'], ['fechaFin', 'Fin', 'date'], ['estado', 'Estado', 'select', ['activa', 'inactiva']]],
        })}>Nueva tarifa</Boton>
      )
    }
    if (page.id === 'repartidores' && puede(sesion, 'logistica.gestionar')) {
      return (
        <Boton variante="secundario" onClick={() => setModalConfig({
          titulo: 'Asignar vehículo', ruta: '/api/logistica/asignaciones',
          campos: [['vehiculoId', 'Vehículo ID', 'number'], ['repartidorId', 'Repartidor ID', 'number']],
        })}>Asignar vehículo</Boton>
      )
    }
    if (page.id === 'alertas' && puede(sesion, 'alertas.atender')) {
      return <Boton variante="secundario" onClick={() => simplePost('/api/alertas/generar', {}, 'Alertas generadas.')}>Generar alertas</Boton>
    }
    return null
  }

  function renderRowActions(row) {
    const btns = []
    if (page.edicion && puede(sesion, page.edicion.permiso)) {
      btns.push(<Boton key="edit" className="boton--chico" onClick={() => abrirEdicion(row)}>Editar</Boton>)
    }
    if (page.id === 'productos' && puede(sesion, 'formatos.leer')) {
      btns.push(<Boton key="fmt" className="boton--chico" onClick={() => setModalFormatos(row)}>Formatos</Boton>)
    }
    if (page.id === 'lotes' && puede(sesion, 'inventario.ajustar')) {
      btns.push(<Boton key="exc" className="boton--chico" variante="peligro" onClick={() => simplePost(`/api/inventario/lotes/${row.loteId}/excluir`, undefined, 'Lote excluido.')}>Excluir</Boton>)
    }
    if (page.id === 'compras') {
      btns.push(<Boton key="det" className="boton--chico" onClick={() => setModalCompraId(row.pedidoId)}>Recibir / Ver</Boton>)
    }
    if (page.id === 'produccion') {
      btns.push(<Boton key="ord" className="boton--chico" onClick={() => setModalOrdenId(row.ordenId)}>Gestionar</Boton>)
    }
    if (page.id === 'ventas') {
      btns.push(<Boton key="vdet" className="boton--chico" onClick={() => setModalVentaId(row.ventaId)}>Pagos / Ver</Boton>)
      if (row.estado === 'pendiente' && puede(sesion, 'ventas.confirmar')) {
        btns.push(<Boton key="vconf" className="boton--chico" variante="primario" onClick={() => simplePost(`/api/ventas/${row.ventaId}/confirmar`, { confirmarEntrega: true }, 'Venta confirmada.')}>Confirmar</Boton>)
      }
    }
    if (page.id === 'activos') {
      if (puede(sesion, 'activos.devolver')) {
        btns.push(<Boton key="dev" className="boton--chico" onClick={() => setModalConfig({
          titulo: `Devolución préstamo #${row.prestamoId}`, ruta: `/api/activos/prestamos/${row.prestamoId}/devoluciones`,
          campos: [['cantidad', 'Cantidad', 'number'], ['estadoActivo', 'Estado activo', 'select', ['bueno', 'dañado']]],
        })}>Devolver</Boton>)
      }
      if (puede(sesion, 'activos.reponer')) {
        btns.push(<Boton key="rep" className="boton--chico" onClick={() => setModalConfig({
          titulo: `Reposición préstamo #${row.prestamoId}`, ruta: `/api/activos/prestamos/${row.prestamoId}/reposiciones`,
          campos: [['cantidad', 'Cantidad', 'number'], ['importeUnitario', 'Importe unitario', 'number']],
        })}>Reponer</Boton>)
      }
    }
    if (page.id === 'cargos_activos' && row.estado !== 'pagado' && puede(sesion, 'activos.reponer')) {
      btns.push(<Boton key="cob" className="boton--chico" variante="primario" onClick={() => setModalConfig({
        titulo: `Cobrar cargo #${row.cargoId}`, ruta: `/api/activos/cargos/${row.cargoId}/pagos`,
        inicial: { importe: row.saldo ?? row.importe },
        campos: [['importe', 'Importe', 'number'], ['medio', 'Medio', 'select', ['efectivo', 'qr', 'transferencia']]],
      })}>Cobrar</Boton>)
    }
    if (page.id === 'reembolsos' && row.estado === 'pendiente' && puede(sesion, 'pedidos.gestionar')) {
      btns.push(<Boton key="apr" className="boton--chico" variante="primario" onClick={() => simplePost(`/api/reembolsos/${row.reembolsoId}/revision`, { aprobar: true }, 'Reembolso aprobado.')}>Aprobar</Boton>)
      btns.push(<Boton key="rec" className="boton--chico" variante="peligro" onClick={() => simplePost(`/api/reembolsos/${row.reembolsoId}/revision`, { aprobar: false, motivo: 'Rechazado desde consola' }, 'Reembolso rechazado.')}>Rechazar</Boton>)
    }
    if (page.id === 'recorridos' && row.recorridoId) {
      btns.push(<Boton key="rec" className="boton--chico" onClick={async () => {
        try { setRecorridoModal(await api.ejecutar('GET', `/api/logistica/recorridos/${row.recorridoId}`, undefined, sesion)) }
        catch (e) { setResultado((prev) => ({ ...prev, ruta: effectiveRuta, error: e.message })) }
      }}>Detalle</Boton>)
    }
    if (page.id === 'entregas') {
      btns.push(<Boton key="ec" className="boton--chico" variante="primario" onClick={() => simplePost(`/api/reparto/entregas/${row.entregaId}/confirmar`, { estado: 'entregado', observacion: 'Entregado' }, 'Entrega confirmada.')}>Confirmar</Boton>)
      btns.push(<Boton key="ef" className="boton--chico" variante="peligro" onClick={() => setModalConfig({
        titulo: `Fallo entrega #${row.entregaId}`, ruta: `/api/reparto/entregas/${row.entregaId}/fallida`,
        campos: [['motivo', 'Motivo de fallo', 'textarea']],
      })}>Fallida</Boton>)
    }
    if (page.id === 'notificaciones') {
      const rutaRetry = row.tipoRegistro === 'comprobante' ? `/api/notificaciones/comprobantes/${row.envioId}/reintentar` : `/api/notificaciones/${row.notificacionId}/reintentar`
      if (row.resultado !== 'enviado') btns.push(<Boton key="ret" className="boton--chico" onClick={() => simplePost(rutaRetry, {}, 'Reintento encolado.')}>Reintentar</Boton>)
    }
    if (page.id === 'alertas' && row.estado === 'activa' && puede(sesion, 'alertas.atender')) {
      btns.push(<Boton key="att" className="boton--chico" onClick={() => simplePost(`/api/alertas/${row.alertaId}/atender`, { observacion: 'Revisada desde el panel' }, 'Alerta atendida.')}>Atender</Boton>)
    }
    if (page.id === 'pedidos' && (row.pedidoClienteId || row.id)) {
      const pid = row.pedidoClienteId ?? row.id
      btns.push(<Boton key="ped" className="boton--chico" onClick={() => setModalPedidoId(pid)}>Gestionar</Boton>)
    }
    return btns.length ? <td className="fila">{btns}</td> : null
  }

  const titulosGrupo = {
    Inventory: 'Inventario',
    'Purchases & production': 'Compras y producción',
    'Sales & customers': 'Ventas y clientes',
    'Web orders & delivery': 'Pedidos y reparto',
    'Reports & system': 'Reportes y control',
  }

  return (
    <div className="pila">
      <div className="pagina">
        <div>
          <h1 className="pagina__titulo">{titulosGrupo[grupo] ?? 'Operaciones'}</h1>
          <p className="pagina__desc">Operación diaria de BajoCero.</p>
        </div>
        <div className="pagina__acciones">
          {renderToolbarExtra()}
          <Boton variante="secundario" onClick={() => setRefresh((n) => n + 1)}><Icono nombre="refrescar" tamano={16} />Actualizar</Boton>
          {page.alta && puede(sesion, page.alta.permiso) && (
            <Boton variante="primario" onClick={() => setModalConfig({ ...page.alta, metodo: 'POST' })}><Icono nombre="mas" tamano={16} />Nuevo</Boton>
          )}
        </div>
      </div>

      <div className="dominio-tabs">
        {pages.map((item) => (
          <button key={item.id} className={`dominio-tab ${activeId === item.id ? 'dominio-tab--active' : ''}`} onClick={() => { setActiveId(item.id); setNotice('') }}>
            {item.titulo}
          </button>
        ))}
      </div>

      {notice && <Alerta tono="exito">{notice}</Alerta>}
      {error && <Alerta tono="error">{error}</Alerta>}

      <Tarjeta
        titulo={page.titulo}
        descripcion={page.descripcion}
        acciones={REPORTES_EXPORTABLES.has(page.id) ? <Boton variante="secundario" className="boton--chico" onClick={exportar}>Exportar Excel</Boton> : null}
      >
        {page.id === 'recetas' && (
          <div className="fila fila--wrap" style={{ marginBottom: 14 }}>
            <Campo etiqueta="Producto ID"><Entrada type="number" style={{ maxWidth: 120 }} value={recetaProdId} onChange={(e) => setRecetaProdId(e.target.value)} /></Campo>
            <Campo etiqueta="Cantidad a calcular"><Entrada type="number" style={{ maxWidth: 120 }} value={recetaReqCant} onChange={(e) => setRecetaReqCant(e.target.value)} /></Campo>
            <div className="fila" style={{ alignSelf: 'end' }}>
              <Boton variante="secundario" onClick={cargarRecetaReq}>Ver requerimientos</Boton>
              {puede(sesion, 'produccion.crear') && (
                <Boton variante="primario" onClick={() => setModalConfig({
                  titulo: `Guardar receta · Producto #${recetaProdId}`,
                  metodo: 'PUT',
                  ruta: `/api/productos/${Number(recetaProdId) || 1}/receta`,
                  campos: [['lineasReceta', 'Insumos (insumoId,cantidadPorUnidad); uno por línea', 'textarea']],
                  armarBody: (v) => ({
                    lineas: String(v.lineasReceta ?? '').split('\n').filter(Boolean).map((l) => {
                      const [insumoId, cantidadPorUnidad] = l.split(',').map((x) => Number(x.trim()))
                      return { insumoId, cantidadPorUnidad }
                    }),
                  }),
                })}>Editar receta</Boton>
              )}
            </div>
          </div>
        )}

        {page.id === 'credito' && (
          <div className="fila fila--wrap" style={{ marginBottom: 14 }}>
            <Campo etiqueta="Cliente ID"><Entrada type="number" style={{ maxWidth: 140 }} value={creditoCliId} onChange={(e) => setCreditoCliId(e.target.value)} /></Campo>
            {puede(sesion, 'credito.actualizar') && (
              <div style={{ alignSelf: 'end' }}>
                <Boton variante="primario" onClick={() => setModalConfig({
                  titulo: `Configurar crédito · Cliente #${creditoCliId}`,
                  metodo: 'PUT',
                  ruta: `/api/clientes/${Number(creditoCliId) || 1}/credito`,
                  inicial: creditoData ?? {},
                  campos: [['estado', 'Estado', 'select', ['habilitado', 'suspendido']], ['limite', 'Límite', 'number'], ['plazoDias', 'Plazo (días)', 'number'], ['condiciones', 'Condiciones', 'textarea']],
                })}>Editar crédito</Boton>
              </div>
            )}
          </div>
        )}

        {page.id === 'pedidos' && (
          <div className="fila fila--wrap" style={{ marginBottom: 14 }}>
            <Entrada style={{ maxWidth: 220 }} placeholder="Buscar pedidos (texto)…" value={pedidoQuery} onChange={(e) => setPedidoQuery(e.target.value)} />
            <Entrada type="number" style={{ maxWidth: 160 }} placeholder="Abrir Pedido ID" value={pedidoLookupId} onChange={(e) => setPedidoLookupId(e.target.value)} />
            <Boton variante="primario" disabled={!pedidoLookupId} onClick={() => setModalPedidoId(Number(pedidoLookupId))}>Abrir pedido</Boton>
          </div>
        )}

        {loading ? <Cargando /> : data == null ? <Vacio titulo="Sin datos" detalle={error || 'Selecciona o consulta un registro.'} /> : (
          <>
            {!Array.isArray(data) && <MetricGrid data={data} />}
            {page.id === 'credito' && creditoData && <MetricGrid data={creditoData} />}
            {recetaReq && page.id === 'recetas' && (
              <div style={{ marginBottom: 14 }}>
                <Tabla columnas={['Insumo', 'Unidad', 'Requerido', 'Disponible', 'Suficiente', 'Faltante']}>
                  {recetaReq.map((r) => <tr key={r.insumoId}><td>{r.insumo}</td><td>{r.unidadMedida}</td><td>{r.requerido}</td><td>{r.disponible}</td><td>{r.suficiente ? 'Sí' : 'No'}</td><td>{r.faltante}</td></tr>)}
                </Tabla>
              </div>
            )}
            {page.columnas && rows.length > 0 ? (
              <Tabla columnas={[...page.columnas.map(([, label]) => label), ...(page.edicion || ['productos', 'lotes', 'compras', 'produccion', 'ventas', 'activos', 'cargos_activos', 'reembolsos', 'recorridos', 'entregas', 'notificaciones', 'alertas'].includes(page.id) ? ['Acciones'] : [])]}>
                {rows.map((row, index) => (
                  <tr key={row.id ?? row.productoId ?? row.insumoId ?? row.almacenamientoId ?? row.proveedorId ?? row.ventaId ?? row.pedidoId ?? row.ordenId ?? row.prestamoId ?? row.cargoId ?? row.reembolsoId ?? row.alertaId ?? index}>
                    {page.columnas.map(([key]) => (
                      <td key={key}>{key.toLowerCase().includes('estado') || key === 'resultado' ? <Estado valor={row[key]} /> : fmt(row[key])}</td>
                    ))}
                    {renderRowActions(row)}
                  </tr>
                ))}
              </Tabla>
            ) : page.id === 'pedidos' && rows.length > 0 ? (
              <Tabla columnas={['Pedido', 'Cliente / Título', 'Detalle', 'Estado', 'Acciones']}>
                {rows.map((row, i) => (
                  <tr key={row.pedidoClienteId ?? row.id ?? i}>
                    <td>#{row.pedidoClienteId ?? row.id ?? '—'}</td>
                    <td>{row.titulo ?? row.cliente ?? row.nombre ?? '—'}</td>
                    <td>{row.detalle ?? row.incidencias ?? row.fechaHoraEstado ?? '—'}</td>
                    <td>{row.estado ? <Estado valor={row.estado} /> : '—'}</td>
                    {renderRowActions(row)}
                  </tr>
                ))}
              </Tabla>
            ) : rows.length > 0 ? (
              <div className="domain-cards">
                {rows.map((row, i) => (
                  <article className="domain-card" key={row.id ?? row.productoId ?? row.insumoId ?? row.ventaId ?? row.pedidoId ?? i}>
                    <div className="fila fila--entre">
                      <strong>{row.nombre ?? row.producto ?? row.insumo ?? row.cliente ?? row.tipo ?? `${page.titulo} ${i + 1}`}</strong>
                      {row.estado && <Estado valor={row.estado} />}
                    </div>
                    <div className="domain-card__details">
                      {Object.entries(row).filter(([, value]) => value != null && typeof value !== 'object').slice(0, 6).map(([key, value]) => (
                        <span key={key}><small>{key.replaceAll(/([A-Z])/g, ' $1')}</small>{fmt(value)}</span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Vacio titulo="Todavía no hay registros" detalle="Cuando registres operaciones, aparecerán aquí." />
            )}
          </>
        )}
      </Tarjeta>

      <FormModal config={modalConfig} sesion={sesion} onCerrar={() => setModalConfig(null)} onGuardado={ok} />
      <FormatosModal producto={modalFormatos} sesion={sesion} onCerrar={() => setModalFormatos(null)} onActualizado={() => setRefresh((n) => n + 1)} />
      <DetalleVentaModal ventaId={modalVentaId} sesion={sesion} onCerrar={() => setModalVentaId(null)} onActualizado={ok} />
      <DetalleCompraModal pedidoId={modalCompraId} sesion={sesion} onCerrar={() => setModalCompraId(null)} onActualizado={ok} />
      <DetalleOrdenModal ordenId={modalOrdenId} sesion={sesion} onCerrar={() => setModalOrdenId(null)} onActualizado={ok} />
      <DetallePedidoModal pedidoId={modalPedidoId} sesion={sesion} onCerrar={() => setModalPedidoId(null)} onActualizado={ok} />

      <Modal abierto={!!recorridoModal} ancho="lg" titulo={`Recorrido #${recorridoModal?.recorridoId}`} onCerrar={() => setRecorridoModal(null)}>
        {recorridoModal && (
          <div className="pila">
            <pre className="mono texto-pequeno" style={{ maxHeight: 280, overflow: 'auto' }}>{JSON.stringify(recorridoModal, null, 2)}</pre>
            {puede(sesion, 'reparto.ejecutar') && (
              <div className="fila">
                <Boton variante="secundario" onClick={() => setModalConfig({
                  titulo: `Asignar pedidos · Recorrido #${recorridoModal.recorridoId}`,
                  ruta: `/api/logistica/recorridos/${recorridoModal.recorridoId}/pedidos`,
                  campos: [['pedidoIds', 'IDs de pedidos (coma)'], ['optimizarOrden', 'Optimizar orden', 'bool']],
                })}>Asignar pedidos</Boton>
                <Boton variante="secundario" onClick={() => setModalConfig({
                  titulo: `Confirmar carga · Recorrido #${recorridoModal.recorridoId}`,
                  ruta: `/api/logistica/recorridos/${recorridoModal.recorridoId}/carga`,
                  campos: [['lineasCarga', 'Carga (loteId,formatoId,cantidad); una por línea', 'textarea']],
                  armarBody: (v) => ({
                    lineas: String(v.lineasCarga ?? '').split('\n').filter(Boolean).map((l) => {
                      const [loteId, formatoId, cantidad] = l.split(',').map((x) => Number(x.trim()))
                      return { loteId, formatoId, cantidad }
                    }),
                  }),
                })}>Confirmar carga</Boton>
                <Boton variante="primario" onClick={() => setModalConfig({
                  titulo: `Cerrar recorrido #${recorridoModal.recorridoId}`,
                  ruta: `/api/logistica/recorridos/${recorridoModal.recorridoId}/cierre`,
                  campos: [['lineasCierre', 'Cierre (loteId,formatoId,entregados,retornados,perdidos,destinoAlmacenamientoId)', 'textarea']],
                  armarBody: (v) => ({
                    lineas: String(v.lineasCierre ?? '').split('\n').filter(Boolean).map((l) => {
                      const [loteId, formatoId, entregados, retornados, perdidos, destinoAlmacenamientoId] = l.split(',').map((x) => Number(x.trim()))
                      return { loteId, formatoId, entregados, retornados, perdidos, destinoAlmacenamientoId: destinoAlmacenamientoId || null }
                    }),
                  }),
                })}>Cerrar recorrido</Boton>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
