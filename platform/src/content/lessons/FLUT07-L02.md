---
{
  "id": "FLUT07-L02",
  "moduleId": "FLUT07",
  "order": 2,
  "method": "legacy",
  "slug": "rutas-anidadas-parametros-id-query-params-y-shellroute-con-bottomnavigationbar",
  "title": "Rutas anidadas, parámetros :id, query params y ShellRoute con BottomNavigationBar",
  "summary": "Implementa arquitecturas de navegación avanzadas: extracción de path y query parameters con GoRouterState y diseño de barras de navegación persistentes con ShellRoute.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Rutas anidadas, parámetros :id, query params y ShellRoute con BottomNavigationBar.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT07-L01"
  ],
  "activities": [
    {
      "id": "flut07-l02-act01",
      "kind": "predict",
      "prompt": "Capturar el identificador del pedido desde la URL '/orders/:orderId' y pasarlo como propiedad fuertemente tipada a la pantalla de detalle. Define una subruta con path ':orderId' y extrae el parámetro usando state.pathParameters['orderId']! en el builder.",
      "hints": [
        "final orderId = state.pathParameters['orderId'] ?? '';",
        "Pasa el orderId al constructor: OrderDetailScreen(orderId: orderId).",
        "En subrutas anidadas, no inicies el path con '/'; usa ':orderId'."
      ]
    },
    {
      "id": "flut07-l02-act02",
      "kind": "explain",
      "prompt": "Filtrar el menú de comida según la categoría recibida en la URL '/catalog?category=pizzas&sort=price'. Extrae los query parameters 'category' y 'sort' usando state.uri.queryParameters dentro del builder de la ruta del catálogo.",
      "hints": [
        "final category = state.uri.queryParameters['category'] ?? 'todos';",
        "En versiones modernas de go_router se usa state.uri.queryParameters en lugar de queryParams.",
        "Puedes navegar con context.go('/catalog?category=hamburguesas')."
      ]
    },
    {
      "id": "flut07-l02-act03",
      "kind": "debug",
      "prompt": "Mantener una BottomNavigationBar fija mientras las páginas secundarias cambian dentro de su cuerpo sin parpadeos. Configura un ShellRoute cuyo builder retorne un Scaffold con NavigationBar y reciba el widget child dinámico.",
      "hints": [
        "En onDestinationSelected: if (index == 0) context.go('/home'); else context.go('/orders');",
        "El parámetro child representa el widget correspondiente a la subruta activa.",
        "Las subrutas van dentro del array routes de ShellRoute."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "go_router package",
      "url": "https://pub.dev/packages/go_router",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Navigation and routing in Flutter",
      "url": "https://docs.flutter.dev/ui/navigation",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "NavigationBar class documentation",
      "url": "https://api.flutter.dev/flutter/material/NavigationBar-class.html",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia técnica y sintáctica entre pathParameters y queryParameters en GoRouter?",
    "¿Por qué ShellRoute es superior a envolver cada pantalla individual en un Scaffold con la misma NavigationBar?",
    "¿Cómo evita ShellRoute que el BottomNavigationBar se redibuje o pierda su estado de animación al cambiar de pestaña?",
    "¿Cómo pasarías un objeto complejo en la navegación usando el parámetro extra de GoRouter?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut07-l02"
  }
}
---

# Rutas anidadas, parámetros :id, query params y ShellRoute con BottomNavigationBar

A medida que Delivery Lab crece en complejidad, una lista plana de rutas no es suficiente. Requerimos:
1. **Rutas jerárquicas**: `/orders/8401/tracking` donde cada segmento aporta contexto al siguiente.
2. **Parámetros dinámicos y de filtrado**: IDs de pedido y filtros de búsqueda por precio o categoría.
3. **Cascarón visual persistente (`ShellRoute`)**: Mantener una barra de navegación inferior (`BottomNavigationBar`) fija en pantalla mientras el contenido interno cambia con animaciones suaves.

---

## 1. Parámetros de Ruta (`pathParameters`)

Un **parámetro de ruta** forma parte obligatoria de la estructura jerárquica de la URL. Se declara anteponiendo dos puntos `:` al nombre del parámetro.

```dart
GoRoute(
  path: '/orders',
  builder: (context, state) => const OrdersScreen(),
  routes: [
    // Subruta anidada: no lleva barra diagonal inicial '/'
    GoRoute(
      path: ':orderId', // URL resultante: /orders/8401
      builder: (context, state) {
        // Acceso seguro mediante state.pathParameters
        final orderId = state.pathParameters['orderId'] ?? '0';
        return OrderDetailScreen(orderId: orderId);
      },
    ),
  ],
)
```

Para navegar a esta ruta desde cualquier widget:

```dart
context.go('/orders/${order.id}');
```

---

## 2. Parámetros de Consulta (`queryParameters`)

Los **query parameters** son opcionales y aparecen tras el signo de interrogación `?` en la URL. Son idóneos para filtros, búsquedas y paginación.

```dart
GoRoute(
  path: '/explore',
  builder: (context, state) {
    // Lectura a través de state.uri.queryParameters
    final query = state.uri.queryParameters['q'] ?? '';
    final category = state.uri.queryParameters['category'] ?? 'all';
    final page = int.tryParse(state.uri.queryParameters['page'] ?? '1') ?? 1;

    return ExploreScreen(query: query, category: category, page: page);
  },
)
```

Navegando con query params:

```dart
context.go(
  Uri(
    path: '/explore',
    queryParameters: {'q': 'pizza', 'category': 'italian'},
  ).toString(),
);
```

---

## 3. Navegación persistente con `ShellRoute`

El problema clásico en aplicaciones móviles con pestañas inferiores (`BottomNavigationBar`) es que, si cada pantalla tiene su propio `Scaffold`, cambiar de pestaña provoca que la barra parpadee, se destruya y se vuelva a montar, arruinando la experiencia de usuario.

`ShellRoute` resuelve esto proporcionando una "concha" o armazón estático que envuelve las subrutas hijas.

```
┌──────────────────────────────────────────────┐
│                  ShellRoute                  │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │                                        │  │
│  │          child: Subruta activa         │  │
│  │         (/feed, /orders, /profile)     │  │
│  │                                        │  │
│  └────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────┐  │
│  │       NavigationBar persistente        │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘
```

### Implementación en Delivery Lab

```dart
final GoRouter shellRouter = GoRouter(
  initialLocation: '/feed',
  routes: [
    // ShellRoute envuelve las 3 pestañas principales
    ShellRoute(
      builder: (BuildContext context, GoRouterState state, Widget child) {
        return ScaffoldShell(child: child);
      },
      routes: [
        GoRoute(
          path: '/feed',
          builder: (context, state) => const RestaurantsFeedScreen(),
        ),
        GoRoute(
          path: '/orders',
          builder: (context, state) => const ActiveOrdersScreen(),
        ),
        GoRoute(
          path: '/profile',
          builder: (context, state) => const UserProfileScreen(),
        ),
      ],
    ),
    
    // Rutas fuera del Shell (ej. Login o Checkout a pantalla completa)
    GoRoute(
      path: '/checkout',
      builder: (context, state) => const FullscreenCheckoutScreen(),
    ),
  ],
);
```

### El widget `ScaffoldShell` con sincronización de pestañas

```dart
class ScaffoldShell extends StatelessWidget {
  final Widget child;

  const ScaffoldShell({super.key, required this.child});

  int _calculateSelectedIndex(BuildContext context) {
    final String location = GoRouterState.of(context).uri.toString();
    if (location.startsWith('/feed')) return 0;
    if (location.startsWith('/orders')) return 1;
    if (location.startsWith('/profile')) return 2;
    return 0;
  }

  void _onItemTapped(int index, BuildContext context) {
    switch (index) {
      case 0:
        context.go('/feed');
        break;
      case 1:
        context.go('/orders');
        break;
      case 2:
        context.go('/profile');
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child, // El contenido de la subruta activa
      bottomNavigationBar: NavigationBar(
        selectedIndex: _calculateSelectedIndex(context),
        onDestinationSelected: (index) => _onItemTapped(index, context),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.restaurant_outlined),
            selectedIcon: Icon(Icons.restaurant),
            label: 'Explorar',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long),
            label: 'Mis Pedidos',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Perfil',
          ),
        ],
      ),
    );
  }
}
```

Gracias a `ShellRoute`, las pestañas no sufren parpadeos y la navegación se siente 100% nativa y reactiva.
