---
{
  "id": "FLUT05-L01",
  "moduleId": "FLUT05",
  "order": 1,
  "method": "legacy",
  "slug": "armazon-visual-scaffold-appbar-y-contenedores-base",
  "title": "El armazón visual: Scaffold, AppBar y contenedores base",
  "summary": "Construye la estructura de toda pantalla móvil: Scaffold, AppBar, FloatingActionButton y cajas de contención básicas (Container, SizedBox, Padding).",
  "estimatedMinutes": 30,
  "objectives": [
    "Diseñar pantallas completas basadas en la plantilla arquitectónica de Scaffold.",
    "Configurar la cabecera AppBar con títulos tipados, iconos de acción (actions) y navegación de retorno.",
    "Añadir botones de acción flotante (FloatingActionButton) sincronizados con la animación de entrada.",
    "Comparar Container (caja versátil con decoración y gradientes) frente a SizedBox (espaciador ultraligero y económico)."
  ],
  "prerequisites": [
    "FLUT04-L03"
  ],
  "activities": [
    {
      "id": "sizedbox-vs-container-perf",
      "kind": "predict",
      "prompt": "Para separar dos widgets verticalmente por 16 píxeles de espacio vacío, ¿por qué los expertos en Flutter eligen siempre 'const SizedBox(height: 16)' antes que 'Container(height: 16)'?",
      "hints": [
        "Container es un widget compuesto muy pesado que internamente crea BoxDecoration, Padding, Constraints, Transform y Align.",
        "SizedBox es un RenderObject ultraligero que solo reserva ancho o alto en el árbol de layout.",
        "Además, SizedBox puede declararse con 'const', lo que significa que no consume ciclos de CPU ni memoria RAM en los rebuilds."
      ]
    },
    {
      "id": "scaffold-drawer-snackbar-host",
      "kind": "explain",
      "prompt": "¿Qué rol fundamental cumple el widget 'Scaffold' como anfitrión de componentes flotantes como BottomSheets, SnackBar y Drawers laterales?",
      "hints": [
        "Scaffold implementa la estructura visual de la especificación Material Design para una pantalla completa.",
        "Gestiona automáticamente las áreas seguras de notch y barra de estado de los teléfonos mediante SafeArea.",
        "Provee el contexto necesario para que 'ScaffoldMessenger.of(context).showSnackBar(...)' muestre notificaciones emergentes sin tapar botones clave."
      ]
    },
    {
      "id": "container-boxdecoration-debug",
      "kind": "debug",
      "prompt": "Un desarrollador escribió 'Container(color: Colors.blue, decoration: BoxDecoration(borderRadius: BorderRadius.circular(10)))' y la app falló con una excepción en tiempo de ejecución. ¿Cuál es el error y cómo se corrige?",
      "hints": [
        "Flutter prohíbe explícitamente definir la propiedad 'color' tanto en el Container como dentro de 'BoxDecoration' al mismo tiempo.",
        "Lanza la aserción: 'Cannot provide both a color and a decoration'.",
        "La corrección es colocar el color SIEMPRE dentro de la decoración: 'Container(decoration: BoxDecoration(color: Colors.blue, borderRadius: BorderRadius.circular(10)))'."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter Scaffold Class",
      "url": "https://docs.flutter.dev/ui/layout",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter Container Widget",
      "url": "https://docs.flutter.dev/ui/widgets/material",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué es indispensable envolver el cuerpo de un Scaffold en un widget 'SafeArea' en teléfonos con notch o barra de gestos?",
    "¿Cuál es la diferencia entre 'SizedBox.shrink()' y 'SizedBox.expand()' al forzar dimensiones mínimas o máximas?",
    "¿Cómo permite la propiedad 'resizeToAvoidBottomInset' de Scaffold controlar si la pantalla se comprime o no cuando se abre el teclado virtual?",
    "¿Por qué se considera una mala práctica abusar de Container anidados en lugar de widgets atómicos especializados como Padding o Align?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut05-l01"
  }
}
---

## 1. El Armazón de la Pantalla: `Scaffold`

En Flutter, prácticamente todas las pantallas individuales arrancan con un widget **`Scaffold`**.  
El Scaffold proporciona los huecos estándar de la arquitectura visual de Material Design:

```dart
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // 1. Cabecera superior
      appBar: AppBar(
        title: const Text('Delivery Lab'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_none),
            onPressed: () {},
          ),
        ],
      ),

      // 2. Cuerpo de la pantalla con protección de notch (SafeArea)
      body: const SafeArea(
        child: Center(
          child: Text('Contenido principal de la aplicación'),
        ),
      ),

      // 3. Botón de acción flotante
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {},
        icon: const Icon(Icons.add_shopping_cart),
        label: const Text('Nuevo Pedido'),
      ),
    );
  }
}
```

---

## 2. Contenedores Base: `Container`, `SizedBox` y `Padding`

Para modelar cajas en Flutter contamos con tres herramientas con perfiles de rendimiento muy diferentes:

### 1. `SizedBox`: El Espaciador Ultraligero
Si solo necesitas dar dimensiones fijas (ancho o alto) o crear espacio en blanco entre dos widgets, **usa siempre `SizedBox`**:
```dart
const SizedBox(height: 16.0); // No consume procesamiento en rebuilds
```

### 2. `Padding`: Márgenes Internos
Cuando solo necesitas alejar los bordes:
```dart
const Padding(
  padding: EdgeInsets.symmetric(horizontal: 20.0, vertical: 12.0),
  child: Text('Dirección de entrega'),
)
```

### 3. `Container`: La Navaja Suiza (Con Cuidado)
Combina fondo, bordes, sombras, gradientes y restricciones.  
> [!CAUTION]
> Si asignas `decoration`, **nunca** dejes la propiedad `color` fuera de `BoxDecoration`, o Flutter lanzará una excepción en tiempo de ejecución:

```dart
Container(
  width: double.infinity, // Ocupa todo el ancho posible
  padding: const EdgeInsets.all(16.0),
  decoration: BoxDecoration(
    color: Colors.white, // 👈 SIEMPRE dentro de BoxDecoration
    borderRadius: BorderRadius.circular(16.0),
    boxShadow: [
      BoxShadow(
        color: Colors.black.withValues(alpha: 0.08),
        blurRadius: 10,
        offset: const Offset(0, 4),
      ),
    ],
  ),
  child: const Text('Tarjeta de entrega estilizada'),
)
```
