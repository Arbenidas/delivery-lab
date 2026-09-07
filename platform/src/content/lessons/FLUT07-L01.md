---
{
  "id": "FLUT07-L01",
  "moduleId": "FLUT07",
  "order": 1,
  "method": "legacy",
  "slug": "de-navigator-1-0-a-la-navegacion-declarativa-moderna-con-gorouter",
  "title": "De Navigator 1.0 a la navegación declarativa moderna con GoRouter",
  "summary": "Analiza las limitaciones del Navigator imperativo clásico (push/pop) y configura GoRouter como el enrutador declarativo estándar para deep linking y sincronización de URL en Flutter.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de De Navigator 1.0 a la navegación declarativa moderna con GoRouter.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT06-L03"
  ],
  "activities": [
    {
      "id": "flut07-l01-act01",
      "kind": "predict",
      "prompt": "Instanciar la configuración base de GoRouter y conectarla a la raíz de la aplicación con MaterialApp.router. Define una instancia global de GoRouter con una ruta raíz '/' que muestre la HomeScreen y pásala al constructor MaterialApp.router.",
      "hints": [
        "GoRoute(path: '/', builder: (context, state) => const HomeScreen())",
        "MaterialApp.router(routerConfig: _router)",
        "En GoRouter la propiedad routerConfig concentra el routeInformationParser, routeInformationProvider y routerDelegate."
      ]
    },
    {
      "id": "flut07-l01-act02",
      "kind": "explain",
      "prompt": "Comprender la diferencia crítica entre reemplazar el stack de navegación y apilar una pantalla encima de otra. En un botón de cierre de sesión usa context.go('/login') para resetear el historial, y en una tarjeta de pedido usa context.push('/orders/101') para permitir regresar.",
      "hints": [
        "Usa context.go('/login') para saltar a una ubicación declarativa absoluta.",
        "Usa context.push('/orders/101') para empujar una ruta sobre la pila actual del Navigator.",
        "context.go manipula el árbol de rutas; context.push agrega una página al stack sin cambiar la jerarquía de URLs base."
      ]
    },
    {
      "id": "flut07-l01-act03",
      "kind": "debug",
      "prompt": "Cerrar una pantalla modal de selección de método de pago y devolver el valor seleccionado a la pantalla invocadora. Al presionar una opción de pago, ejecuta context.pop('Efectivo') y recibe el resultado asíncrono con final result = await context.push('/payment-method').",
      "hints": [
        "context.pop('Efectivo');",
        "El método context.push<T> devuelve un Future<T?> con el valor enviado por pop.",
        "Asegúrate de comprobar si context.canPop() antes de llamar a pop en flujos no controlados."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Navigation and routing in Flutter",
      "url": "https://docs.flutter.dev/ui/navigation",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "go_router package",
      "url": "https://pub.dev/packages/go_router",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Deep linking overview",
      "url": "https://docs.flutter.dev/ui/navigation/deep-linking",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué Navigator 1.0 (Navigator.of(context).pushNamed) fallaba sistemáticamente en plataformas web y con deep links en dispositivos móviles?",
    "¿Cuál es la diferencia fundamental entre context.go() y context.push() en términos del stack de páginas?",
    "¿Qué ventajas aporta MaterialApp.router(routerConfig: ...) frente al esquema clásico de routes: {'/': ...}?",
    "¿Cómo resuelve GoRouter la sincronización bidireccional entre la URL del navegador y el estado interno de la app?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut07-l01"
  }
}
---

# De Navigator 1.0 a la navegación declarativa moderna con GoRouter

En los albores de Flutter, la navegación se manejaba con el modelo **Navigator 1.0**: una arquitectura puramente imperativa inspirada en stacks o pilas de cartas:

```dart
// Estilo imperativo antiguo (Navigator 1.0)
Navigator.of(context).push(
  MaterialPageRoute(builder: (context) => const OrderDetailScreen()),
);
Navigator.of(context).pop();
```

Si bien esto funcionaba de forma aceptable en apps móviles sencillas donde el usuario solo avanzaba o retrocedía, se desmoronaba por completo ante tres requisitos del desarrollo moderno:
1. **Soporte Web y URL sincronizada**: Al modificar la URL manualmente en el navegador web o pulsar los botones Adelante/Atrás del browser, el stack interno no sabía cómo sincronizarse.
2. **Deep Linking universal**: Si un cliente de Delivery Lab abre un enlace `https://deliverylab.dev/orders/8401` desde WhatsApp o una notificación push, la app debe reconstruir de forma automática la jerarquía completa: `Home -> Historial -> Pedido #8401`, no solo mostrar una pantalla aislada flotando en la nada.
3. **Navegación declarativa**: La pantalla mostrada debe ser una función pura del estado de la aplicación, no una acumulación impredecible de llamadas `push()` manuales.

---

## 1. El salto a Router (Navigator 2.0) y la salvación con GoRouter

Flutter 2.0 introdujo la API declarativa oficial `Router` (coloquialmente llamada *Navigator 2.0*), compuesta por `RouteInformationParser`, `RouteInformationProvider` y `RouterDelegate`. Sin embargo, esta API requiere cientos de líneas de código repetitivo (*boilerplate*) para casos de uso comunes.

El equipo oficial de Flutter adoptó y mantiene el paquete de primer nivel **`go_router`**, que encapsula toda la potencia de Navigator 2.0 en una API declarativa, intuitiva y sumamente elegante.

```
┌────────────────────────────────────────────────────────┐
│                        GoRouter                        │
│  (Configuración declarativa basada en rutas y URLs)    │
└───────────────────────────┬────────────────────────────┘
                            │
            ┌───────────────┴───────────────┐
            ▼                               ▼
  Sincronización Web               Móvil / Deep Links
(URL, botones del browser)       (Push Notifications, Links)
```

---

## 2. Configuración fundamental de GoRouter

Para usar GoRouter, primero agrega la dependencia a tu `pubspec.yaml`:

```yaml
dependencies:
  flutter:
    sdk: flutter
  go_router: ^14.0.0
```

Luego, define la configuración de rutas y conéctala en tu widget raíz:

```dart
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

// 1. Instancia global o singleton del router
final GoRouter deliveryRouter = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(
      path: '/',
      builder: (BuildContext context, GoRouterState state) {
        return const HomeScreen();
      },
    ),
    GoRoute(
      path: '/orders',
      builder: (BuildContext context, GoRouterState state) {
        return const OrdersListScreen();
      },
    ),
    GoRoute(
      path: '/profile',
      builder: (BuildContext context, GoRouterState state) {
        return const ProfileScreen();
      },
    ),
  ],
);

// 2. Conexión en MaterialApp.router
class DeliveryApp extends StatelessWidget {
  const DeliveryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Delivery Lab',
      routerConfig: deliveryRouter, // Reemplaza home y routes
      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.deepOrange),
    );
  }
}
```

---

## 3. Navegando entre pantallas: `context.go` vs `context.push`

GoRouter inyecta extensiones muy potentes en el `BuildContext`:

### `context.go(String location)`: Salto de ubicación declarativo
Cambia la ubicación URL activa del árbol de rutas. **Reconstruye el stack de acuerdo con la jerarquía declarada de la ruta destino**:

```dart
// Tras autenticarse exitosamente, saltar a Home sin poder regresar a Login
context.go('/home');
```

### `context.push(String location)`: Apilado imperativo sobre el stack
Coloca una nueva página encima de la actual, sin importar si existe una relación jerárquica de rutas padre/hijo:

```dart
// Abrir una vista de configuración encima de la actual con botón Atrás automático
context.push('/settings');
```

### Tabla comparativa

| Método | Efecto en la URL | Efecto en el historial (Atrás) | Caso de uso ideal |
| :--- | :--- | :--- | :--- |
| `context.go('/path')` | Actualiza la URL y el árbol de páginas | Reemplaza el stack según la jerarquía de la ruta | Login exitoso, cambio de pestañas principales |
| `context.push('/path')` | Actualiza la URL | Apila una nueva página encima de la anterior | Abrir detalle de producto o pantalla de ayuda |
| `context.pop([result])` | Vuelve a la URL previa | Desapila la página superior y puede retornar un valor | Cerrar un modal, cancelar una acción |

---

## 4. Retornando datos al cerrar pantallas

Al igual que en Navigator clásico, puedes esperar de forma asíncrona un resultado proveniente de una pantalla secundaria:

```dart
// En la pantalla de checkout:
Future<void> _selectTip() async {
  // push<T> devuelve Future<T?>
  final double? selectedTip = await context.push<double>('/select-tip');
  
  if (selectedTip != null) {
    print('El cliente seleccionó una propina de: \$$selectedTip');
  }
}

// En la pantalla de propinas (/select-tip):
ElevatedButton(
  onPressed: () {
    context.pop(15.0); // Cierra y envía 15.0 de vuelta
  },
  child: const Text('Propina: \$15.00'),
)
```

Con GoRouter, la arquitectura de navegación de Delivery Lab queda lista tanto para emuladores móviles como para despliegue web y enlaces profundos de marketing.
