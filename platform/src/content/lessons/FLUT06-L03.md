---
{
  "id": "FLUT06-L03",
  "moduleId": "FLUT06",
  "order": 3,
  "method": "legacy",
  "slug": "reto-de-ui-creacion-paso-a-paso-de-deliveryordercard-reutilizable-y-responsive",
  "title": "Reto de UI: Creación paso a paso de DeliveryOrderCard reutilizable y responsive",
  "summary": "Pondrás a prueba todo lo aprendido construyendo una tarjeta de pedido profesional con badges dinámicos de estado, soporte para modo oscuro, prevención de overflow y microinteracciones táctiles.",
  "estimatedMinutes": 30,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Reto de UI: Creación paso a paso de DeliveryOrderCard reutilizable y responsive.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT06-L02"
  ],
  "activities": [
    {
      "id": "flut06-l03-act01",
      "kind": "predict",
      "prompt": "Renderizar el ID de pedido y un chip de estado que cambie de color automáticamente según sea 'En Cocina', 'En Camino' o 'Entregado'. Crea una función auxiliar que devuelva un Color según el estado de la orden y úsala para pintar un Container con bordes redondeados en la cabecera.",
      "hints": [
        "Usa una expresión switch (status) { 'En Camino' => Colors.orange, 'Entregado' => Colors.green, _ => Colors.blue }.",
        "Envuelve el texto en un Container con BoxDecoration(color: color.withOpacity(0.15), borderRadius: BorderRadius.circular(8)).",
        "Asegúrate de que el texto interior use el mismo color primario pero con opacidad 1.0."
      ]
    },
    {
      "id": "flut06-l03-act02",
      "kind": "explain",
      "prompt": "Integrar icono de mapa y dirección de entrega asegurando que nombres de calles de 100 caracteres nunca causen RenderFlex overflow. Construye una fila con el icono de geolocalización a la izquierda y un Expanded con Column a la derecha conteniendo el nombre del cliente y la dirección truncada a 2 líneas.",
      "hints": [
        "Envuelve la Column interior en un Expanded.",
        "Añade maxLines: 2 y overflow: TextOverflow.ellipsis al Text de la dirección.",
        "Mantén crossAxisAlignment: CrossAxisAlignment.start en la Column para alinear el texto a la izquierda."
      ]
    },
    {
      "id": "flut06-l03-act03",
      "kind": "debug",
      "prompt": "Componer el widget DeliveryOrderCard completo dentro de una Card de Material con efecto ripple al pulsar y un botón de llamada rápida. Une la cabecera, la dirección y una barra inferior con el monto total y un IconButton de llamada en una sola tarjeta interactiva.",
      "hints": [
        "clipBehavior: Clip.antiAlias garantiza que la onda de InkWell quede recortada en las esquinas redondeadas de la Card.",
        "Separa las secciones con SizedBox(height: 12) o un Divider() suave.",
        "Expón callbacks onTap y onCallPressed como parámetros obligatorios del widget."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Design in Flutter",
      "url": "https://docs.flutter.dev/ui/design",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Card class documentation",
      "url": "https://api.flutter.dev/flutter/material/Card-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "ThemeData class documentation",
      "url": "https://api.flutter.dev/flutter/material/ThemeData-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué es indispensable usar clipBehavior: Clip.antiAlias en una Card que contiene un InkWell?",
    "¿Qué ventajas ofrece extraer DeliveryOrderCard a su propio archivo Dart independiente frente a declararlo inline en la pantalla?",
    "¿Cómo adaptarías los colores de esta tarjeta para que soporte automáticamente el modo oscuro (Dark Theme) usando Theme.of(context)?",
    "¿Por qué la propiedad crossAxisAlignment: CrossAxisAlignment.start en la cabecera o cuerpo evita que los iconos se desalineen con textos multilínea?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut06-l03"
  }
}
---

# Reto de UI: Creación paso a paso de DeliveryOrderCard reutilizable y responsive

En este reto práctico de consolidación, aplicarás todo el conocimiento acumulado hasta ahora:
- Jerarquía y composición declarativa.
- Prevención de desbordamientos con `Expanded` y `TextOverflow`.
- Retroalimentación táctil con `Card` e `InkWell`.
- Extracción de componentes limpios y testeables para el proyecto Delivery Lab.

---

## 1. Requisitos de diseño del componente

La tarjeta `DeliveryOrderCard` es la pieza central de la pantalla principal de nuestros repartidores. Debe cumplir con las siguientes especificaciones:

1. **Cabecera**:
   - Identificador del pedido (ej. `#DEL-8401`).
   - Badge o píldora de estado con color semántico (`Preparando`, `En Camino`, `Entregado`).
2. **Cuerpo de entrega**:
   - Nombre del cliente y dirección física de entrega con icono.
   - Resistencia total a textos extremadamente largos sin generar desbordamiento (`RenderFlex overflow`).
3. **Pie de tarjeta**:
   - Hora estimada de llegada o tiempo transcurrido.
   - Monto total a cobrar/entregar formateado con moneda.
   - Botón de llamada rápida directa al cliente sin tener que entrar al detalle.
4. **Interacción y estética**:
   - Ondas de tinta de Material respetando el radio de curvatura de 16 píxeles.
   - Adaptación transparente a temas claro y oscuro mediante `Theme.of(context)`.

---

## 2. Código fuente completo de `DeliveryOrderCard`

Crea este archivo en `lib/features/orders/presentation/widgets/delivery_order_card.dart` en tu proyecto de Flutter:

```dart
import 'package:flutter/material.dart';

enum DeliveryStatus { preparing, inTransit, delivered, cancelled }

class DeliveryOrder {
  final String id;
  final String customerName;
  final String address;
  final double totalAmount;
  final String estimatedTime;
  final DeliveryStatus status;

  const DeliveryOrder({
    required this.id,
    required this.customerName,
    required this.address,
    required this.totalAmount,
    required this.estimatedTime,
    required this.status,
  });
}

class DeliveryOrderCard extends StatelessWidget {
  final DeliveryOrder order;
  final VoidCallback onTap;
  final VoidCallback onCallCustomer;

  const DeliveryOrderCard({
    super.key,
    required this.order,
    required this.onTap,
    required this.onCallCustomer,
  });

  Color _getStatusColor(DeliveryStatus status) {
    switch (status) {
      case DeliveryStatus.preparing:
        return Colors.blue;
      case DeliveryStatus.inTransit:
        return Colors.orange;
      case DeliveryStatus.delivered:
        return Colors.green;
      case DeliveryStatus.cancelled:
        return Colors.red;
    }
  }

  String _getStatusText(DeliveryStatus status) {
    switch (status) {
      case DeliveryStatus.preparing:
        return 'En Cocina';
      case DeliveryStatus.inTransit:
        return 'En Camino';
      case DeliveryStatus.delivered:
        return 'Entregado';
      case DeliveryStatus.cancelled:
        return 'Cancelado';
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final statusColor = _getStatusColor(order.status);

    return Card(
      elevation: 2,
      clipBehavior: Clip.antiAlias, // Recorta el ripple en las esquinas curvas
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. Cabecera con ID y Badge de estado
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Pedido #${order.id}',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusColor.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: statusColor.withOpacity(0.4)),
                    ),
                    child: Text(
                      _getStatusText(order.status),
                      style: TextStyle(
                        color: statusColor,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // 2. Información del cliente y dirección a prueba de overflow
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.location_on, color: theme.colorScheme.primary, size: 22),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          order.customerName,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          order.address,
                          style: theme.textTheme.bodyMedium?.copyWith(
                            color: theme.textTheme.bodyMedium?.color?.withOpacity(0.7),
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.phone_outlined),
                    color: Colors.green.shade600,
                    tooltip: 'Llamar al cliente',
                    onPressed: onCallCustomer,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(height: 1),
              const SizedBox(height: 12),

              // 3. Pie con tiempo estimado y monto total
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.access_time, size: 16, color: Colors.grey),
                      const SizedBox(width: 4),
                      Text(
                        order.estimatedTime,
                        style: const TextStyle(color: Colors.grey, fontSize: 13),
                      ),
                    ],
                  ),
                  Text(
                    '\$${order.totalAmount.toStringAsFixed(2)}',
                    style: theme.textTheme.titleMedium?.copyWith(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

---

## 3. Demostración en vivo en una lista scrolleable

Para verificar la tarjeta en acción, insértala en un `ListView.builder`:

```dart
final sampleOrders = [
  const DeliveryOrder(
    id: '8401',
    customerName: 'Valeria Mendoza',
    address: 'Av. Insurgentes Sur 1602, Crédito Constructor, Benito Juárez, CDMX',
    totalAmount: 345.50,
    estimatedTime: '15 - 20 min',
    status: DeliveryStatus.inTransit,
  ),
  const DeliveryOrder(
    id: '8402',
    customerName: 'Carlos Slim',
    address: 'Paseo de la Reforma 222, Juárez, Cuauhtémoc, CDMX',
    totalAmount: 890.00,
    estimatedTime: 'Entregado hace 5 min',
    status: DeliveryStatus.delivered,
  ),
];

ListView.builder(
  padding: const EdgeInsets.all(16),
  itemCount: sampleOrders.length,
  itemBuilder: (context, index) {
    return DeliveryOrderCard(
      order: sampleOrders[index],
      onTap: () => print('Ir a detalle de orden ${sampleOrders[index].id}'),
      onCallCustomer: () => print('Llamando a ${sampleOrders[index].customerName}'),
    );
  },
)
```

¡Felicidades! Has completado el reto y construido un componente de UI de grado profesional que utilizaremos en las pantallas del proyecto final de Delivery Lab.
