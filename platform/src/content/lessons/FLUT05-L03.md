---
{
  "id": "FLUT05-L03",
  "moduleId": "FLUT05",
  "order": 3,
  "method": "legacy",
  "slug": "capas-y-listas-stack-con-positioned-singlechildscrollview-listview-builder-y-gridview-builder",
  "title": "Capas y listas: Stack con Positioned, SingleChildScrollView, ListView.builder y GridView.builder",
  "summary": "Construye interfaces superpuestas y colecciones scrolleables de alto rendimiento con virtualización de elementos y delegados de cuadrícula.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Capas y listas: Stack con Positioned, SingleChildScrollView, ListView.builder y GridView.builder.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT05-L02"
  ],
  "activities": [
    {
      "id": "flut05-l03-act01",
      "kind": "predict",
      "prompt": "Colocar una etiqueta flotante de 'En Oferta' sobre la esquina superior derecha de la imagen de un platillo. Construye un Stack que contenga un Container con la imagen de fondo y un Positioned ubicado en top: 12 y right: 12 con un Container que actúe como insignia.",
      "hints": [
        "Usa Positioned(top: 12, right: 12, child: Container(...)).",
        "El orden en children importa: los primeros se dibujan al fondo y los últimos arriba.",
        "Asegúrate de envolver el texto de la insignia con relleno adecuado."
      ]
    },
    {
      "id": "flut05-l03-act02",
      "kind": "explain",
      "prompt": "Renderizar una lista de 500 pedidos en curso consumiendo memoria únicamente para los elementos visibles en pantalla. Implementa ListView.builder con itemCount: orders.length e itemBuilder devolviendo un ListTile con el identificador del pedido y su estado.",
      "hints": [
        "itemCount: orders.length.",
        "itemBuilder: (context, index) => ListTile(title: Text(orders[index])).",
        "Nunca uses ListView(children: [...]) con listas grandes porque instancia todos los elementos en memoria al mismo tiempo."
      ]
    },
    {
      "id": "flut05-l03-act03",
      "kind": "debug",
      "prompt": "Diseñar una cuadrícula de 2 columnas de productos con relación de aspecto 0.75 usando SliverGridDelegateWithFixedCrossAxisCount. Configura GridView.builder con gridDelegate fijo de crossAxisCount: 2, childAspectRatio: 0.75 y espaciado de 12 píxeles.",
      "hints": [
        "childAspectRatio calcula ancho / alto. 0.75 significa que el alto es mayor que el ancho (ideal para tarjetas de productos con foto y precio).",
        "crossAxisSpacing define el espacio horizontal entre columnas.",
        "mainAxisSpacing define el espacio vertical entre filas."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "ListView class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/ListView-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Stack class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/Stack-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "GridView class documentation",
      "url": "https://api.flutter.dev/flutter/widgets/GridView-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué ListView.builder es infinitamente más eficiente que SingleChildScrollView con un Column para listas medianas o grandes?",
    "¿Cómo determina Stack sus restricciones de tamaño cuando contiene widgets positioned y non-positioned?",
    "¿Qué función cumple childAspectRatio en SliverGridDelegateWithFixedCrossAxisCount?",
    "¿En qué casos específicos es recomendable usar SingleChildScrollView en lugar de ListView?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut05-l03"
  }
}
---

# Capas y listas: Stack con Positioned, SingleChildScrollView, ListView.builder y GridView.builder

En las aplicaciones móviles de entrega bajo demanda como Delivery Lab, dos patrones de UI dominan la experiencia de usuario:

1. **Capas superpuestas**: Marcadores flotantes sobre mapas, badges de notificación sobre carritos de compras y botones de llamada rápida sobre tarjetas de pedido.
2. **Scroll virtualizado de alto rendimiento**: Listas de decenas o cientos de restaurantes, historial de transacciones y catálogos de productos que deben mantener **60 a 120 fotogramas por segundo constantes**.

---

## 1. Composición tridimensional con `Stack` y `Positioned`

Mientras que `Row` y `Column` distribuyen elementos en un plano bidimensional a lo largo de un eje, `Stack` posiciona widgets a lo largo del **eje Z** (hacia el usuario), dibujándolos uno encima de otro en el orden en que aparecen en el array `children`.

```
        Pantalla (Eje Z hacia el usuario)
           ┌─────────────────────┐
           │ [Positioned: Badge] │  <- Capa 2 (último en la lista)
       ┌───┴─────────────────────┴───┐
       │     [Container: Imagen]     │  <- Capa 1 (primer hijo)
       └─────────────────────────────┘
```

### Reglas de tamaño del `Stack`
- El tamaño del `Stack` se calcula a partir de sus hijos **no posicionados** (non-positioned).
- Los hijos envueltos en `Positioned` se anclan a las distancias especificadas (`top`, `bottom`, `left`, `right`) relativas a los bordes del `Stack`.

```dart
// Tarjeta de restaurante con insignia de descuento en Delivery Lab
SizedBox(
  height: 200,
  width: double.infinity,
  child: Stack(
    fit: StackFit.expand, // Obliga al fondo a llenar todo el SizedBox
    children: [
      // 1. Capa de fondo: Imagen
      ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Image.network(
          'https://images.deliverylab.dev/pizzas.jpg',
          fit: BoxFit.cover,
        ),
      ),
      // 2. Capa de oscurecimiento degradado
      Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Colors.transparent, Colors.black.withOpacity(0.7)],
          ),
        ),
      ),
      // 3. Insignia flotante arriba a la derecha
      Positioned(
        top: 12,
        right: 12,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: Colors.redAccent,
            borderRadius: BorderRadius.circular(20),
          ),
          child: const Text(
            '20% OFF',
            style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
          ),
        ),
      ),
    ],
  ),
)
```

---

## 2. Scroll simple vs Virtualización de memoria

Cuando una pantalla excede el alto físico del dispositivo (por ejemplo, un formulario de checkout con campos de dirección, tarjeta y resumen), el teclado virtual desborda el viewport y genera un error `RenderFlex overflowed`.

### `SingleChildScrollView`: Para formularios y pantallas estáticas
Envuelve una `Column` existente permitiendo scroll cuando el teclado se abre:

```dart
SingleChildScrollView(
  padding: const EdgeInsets.all(16),
  child: Column(
    children: [
      TextFormField(decoration: const InputDecoration(labelText: 'Calle')),
      TextFormField(decoration: const InputDecoration(labelText: 'Número exterior')),
      TextFormField(decoration: const InputDecoration(labelText: 'Código Postal')),
      ElevatedButton(onPressed: () {}, child: const Text('Confirmar')),
    ],
  ),
)
```

> **Alerta de Rendimiento**: `SingleChildScrollView` instancia y renderiza **todos sus hijos en memoria inmediatamente**. Si colocas una lista de 200 productos dentro de un `SingleChildScrollView(child: Column(...))`, la app sufrirá caídas graves de memoria y saltos de fotogramas (jank).

---

## 3. `ListView.builder`: La fábrica virtualizada bajo demanda

Para colecciones dinámicas (pedidos del repartidor, historial, menú de comida), Flutter provee `ListView.builder`.

### ¿Cómo funciona la virtualización?
El método `itemBuilder` es una **función constructora**. Flutter solo invoca `itemBuilder` para los elementos que están dentro o a punto de entrar al área visible de la pantalla (el Viewport más un margen de pre-renderizado llamado `cacheExtent`). Al deslizar hacia arriba, los widgets que salen se destruyen o reciclan.

```dart
class ActiveOrdersList extends StatelessWidget {
  final List<OrderModel> orders;

  const ActiveOrdersList({super.key, required this.orders});

  @override
  Widget build(BuildContext context) {
    if (orders.isEmpty) {
      return const Center(child: Text('No hay pedidos activos'));
    }

    return ListView.builder(
      itemCount: orders.length,
      padding: const EdgeInsets.all(12),
      itemBuilder: (BuildContext context, int index) {
        final order = orders[index];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: ListTile(
            leading: CircleAvatar(
              backgroundColor: order.isCompleted ? Colors.green : Colors.blue,
              child: Icon(order.isCompleted ? Icons.check : Icons.delivery_dining),
            ),
            title: Text('Pedido #${order.id} - ${order.customerName}'),
            subtitle: Text(order.deliveryAddress),
            trailing: Text(
              '\$${order.total.toStringAsFixed(2)}',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            onTap: () {
              // Navegar al detalle
            },
          ),
        );
      },
    );
  }
}
```

---

## 4. `GridView.builder`: Cuadrículas de alto rendimiento

Cuando necesitas mostrar un catálogo de productos en dos o más columnas (como en una app de eCommerce o delivery de supermercado), utilizas `GridView.builder`.

El delegado `SliverGridDelegateWithFixedCrossAxisCount` define las matemáticas de la cuadrícula:

```dart
GridView.builder(
  padding: const EdgeInsets.all(16),
  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
    crossAxisCount: 2,        // 2 columnas
    crossAxisSpacing: 16,     // Espacio horizontal entre columnas
    mainAxisSpacing: 16,      // Espacio vertical entre tarjetas
    childAspectRatio: 0.72,   // Ancho / Alto (ancho menor que alto para tarjeta vertical)
  ),
  itemCount: products.length,
  itemBuilder: (context, index) {
    final product = products[index];
    return ProductCard(product: product);
  },
)
```

### Tabla de decisión: ¿Qué widget de scroll utilizar?

| Requisito | Widget recomendado | Ventaja principal |
| :--- | :--- | :--- |
| Formulario estático con inputs | `SingleChildScrollView` | Manejo automático de teclado virtual sin overflow |
| Lista de 5 a 1000+ elementos homogéneos | `ListView.builder` | Virtualización O(1) en consumo de memoria |
| Lista con separadores gráficos | `ListView.separated` | Permite inyectar `Divider()` sin lógica manual |
| Catálogo de productos en 2 o 3 columnas | `GridView.builder` | Rejilla virtualizada y adaptable por aspect ratio |
| Dashboard con listas horizontales y verticales | `CustomScrollView` + `Slivers` | Múltiples scroll views coordinados en un solo hilo |

Con estas herramientas, cualquier pantalla con cientos de elementos cargará instantáneamente a 60 fps estables.
