---
{
  "id": "FLUT07-L03",
  "moduleId": "FLUT07",
  "order": 3,
  "method": "legacy",
  "slug": "guardias-de-navegacion-redirecciones-automaticas-redirect-y-transiciones-animadas",
  "title": "Guardias de navegación, redirecciones automáticas (redirect) y transiciones animadas",
  "summary": "Protege rutas privadas basadas en el estado de autenticación del repartidor, reacciona a cambios reactivos con refreshListenable y personaliza transiciones con CustomTransitionPage.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Guardias de navegación, redirecciones automáticas (redirect) y transiciones animadas.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT07-L02"
  ],
  "activities": [
    {
      "id": "flut07-l03-act01",
      "kind": "predict",
      "prompt": "Impedir que repartidores no autenticados accedan a la ruta '/dashboard', redirigiéndolos a '/login'. Implementa el callback redirect de GoRouter comprobando un booleano isAuthenticated. Si no está autenticado y no está en '/login', devuelve '/login'.",
      "hints": [
        "if (!isLoggedIn && !isLoggingIn) return '/login';",
        "if (isLoggedIn && isLoggingIn) return '/';",
        "Retornar null significa permitir la navegación tal y como fue solicitada."
      ]
    },
    {
      "id": "flut07-l03-act02",
      "kind": "explain",
      "prompt": "Forzar a GoRouter a reevaluar sus redirecciones en el milisegundo exacto en que el usuario inicia o cierra sesión. Pasa una instancia de ChangeNotifier (authNotifier) a la propiedad refreshListenable del constructor GoRouter.",
      "hints": [
        "refreshListenable: authStateNotifier",
        "Cualquier ChangeNotifier o Listenable funciona como disparador de refreshListenable.",
        "Esto elimina por completo la necesidad de escuchar el login en cada pantalla individual."
      ]
    },
    {
      "id": "flut07-l03-act03",
      "kind": "debug",
      "prompt": "Sustituir el salto brusco de página por una suave animación de desvanecimiento (fade) y deslizamiento (slide). En una GoRoute, usa pageBuilder en lugar de builder y retorna un CustomTransitionPage con FadeTransition.",
      "hints": [
        "return FadeTransition(opacity: animation, child: child);",
        "Siempre asigna key: state.pageKey al CustomTransitionPage para que Flutter mantenga la identidad del widget.",
        "Puedes combinar FadeTransition con SlideTransition envolviendo uno dentro de otro."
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
      "label": "Animations in Flutter",
      "url": "https://docs.flutter.dev/ui/animations",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Qué riesgo de bucle infinito existe si en redirect no verificas si el usuario ya se encuentra en '/login'?",
    "¿Cómo funciona refreshListenable internamente y por qué es superior a llamar context.go manual tras autenticarse?",
    "¿Cuál es la diferencia entre declarar redirect en la raíz de GoRouter versus declararlo en un GoRoute específico?",
    "¿Qué beneficios de rendimiento ofrece CustomTransitionPage frente al uso de MaterialPageRoute tradicional?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut07-l03"
  }
}
---

# Guardias de navegación, redirecciones automáticas (redirect) y transiciones animadas

En una aplicación de misión crítica como Delivery Lab, la seguridad de rutas y la suavidad de las transiciones definen el nivel de calidad del producto:
1. **Guardias de navegación (`redirect`)**: Asegurar que un repartidor no autenticado jamás pueda ingresar a la lista de pedidos pendientes ni a la caja de cobro.
2. **Reactividad ante cambios de sesión (`refreshListenable`)**: Si el token JWT de Quarkus expira en segundo plano, la app debe expulsar al usuario y redirigirlo al inicio de sesión de inmediato, sin intervención manual.
3. **Transiciones cinematográficas (`CustomTransitionPage`)**: Reemplazar las transiciones rígidas del sistema operativo por animaciones diseñadas específicamente para la marca.

---

## 1. El callback `redirect` de GoRouter

El método `redirect` se ejecuta antes de montar cualquier pantalla en la jerarquía. Recibe el `BuildContext` y el `GoRouterState` actual, y debe devolver:
- Un `String` con la nueva ruta a la cual desviar al usuario (ej. `'/login'`).
- `null` si la navegación es válida y puede proceder con normalidad.

### El peligro del bucle infinito (Redirect Loop)
Si el usuario no está logueado y tratas de mandarlo a `'/login'`, debes comprobar que **no esté ya en `'/login'`**. De lo contrario:
`redirect -> /login -> redirect -> /login -> redirect ... -> Stack Overflow`.

```dart
String? globalAuthGuard(BuildContext context, GoRouterState state) {
  final bool isAuthenticated = authService.isLoggedIn;
  final bool isGoingToLogin = state.matchedLocation == '/login';

  // Caso 1: No está autenticado y quiere entrar a una ruta protegida
  if (!isAuthenticated && !isGoingToLogin) {
    // Guarda la ubicación original para regresar tras el login
    return '/login?next=${state.matchedLocation}';
  }

  // Caso 2: Ya está autenticado pero intenta entrar de nuevo al login
  if (isAuthenticated && isGoingToLogin) {
    return '/dashboard';
  }

  // Caso 3: Navegación permitida
  return null;
}
```

---

## 2. Reactividad sin esfuerzo con `refreshListenable`

¿Qué ocurre cuando el usuario presiona "Iniciar Sesión" y el backend responde con un token válido? ¿Debes buscar todos los lugares del código donde se invocó el login y llamar a `context.go('/dashboard')`?

**No.** La mejor práctica consiste en vincular el estado de autenticación directamente al router mediante la propiedad `refreshListenable`:

```dart
class AuthService extends ChangeNotifier {
  bool _isAuthenticated = false;
  bool get isAuthenticated => _isAuthenticated;

  void login(String token) {
    _isAuthenticated = true;
    notifyListeners(); // Dispara automáticamente la reevaluación del router
  }

  void logout() {
    _isAuthenticated = false;
    notifyListeners(); // Expulsa inmediatamente al usuario a /login
  }
}

final authService = AuthService();

final GoRouter protectedRouter = GoRouter(
  refreshListenable: authService, // <- MAGIA: GoRouter escucha este ChangeNotifier
  redirect: (context, state) {
    final logged = authService.isAuthenticated;
    final inLogin = state.matchedLocation == '/login';

    if (!logged && !inLogin) return '/login';
    if (logged && inLogin) return '/dashboard';
    return null;
  },
  routes: [
    GoRoute(path: '/login', builder: (c, s) => const LoginScreen()),
    GoRoute(path: '/dashboard', builder: (c, s) => const DashboardScreen()),
  ],
);
```

---

## 3. Transiciones animadas con `CustomTransitionPage`

Para sustituir las transiciones genéricas de plataforma por animaciones de marca, reemplazamos la propiedad `builder` por `pageBuilder` en `GoRoute`:

```dart
GoRoute(
  path: '/tracking/:id',
  pageBuilder: (context, state) {
    final orderId = state.pathParameters['id'] ?? '';
    
    return CustomTransitionPage(
      key: state.pageKey, // Crucial para la identidad del widget en el árbol
      child: OrderTrackingScreen(orderId: orderId),
      transitionDuration: const Duration(milliseconds: 350),
      reverseTransitionDuration: const Duration(milliseconds: 250),
      transitionsBuilder: (context, animation, secondaryAnimation, child) {
        // Animación combinada: Deslizamiento desde abajo con Fade
        const begin = Offset(0.0, 0.2); // Sube ligeramente
        const end = Offset.zero;
        final curve = CurvedAnimation(parent: animation, curve: Curves.easeOutCubic);
        
        final slideAnimation = Tween<Offset>(begin: begin, end: end).animate(curve);
        final fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(curve);

        return SlideTransition(
          position: slideAnimation,
          child: FadeTransition(
            opacity: fadeAnimation,
            child: child,
          ),
        );
      },
    );
  },
)
```

### Tipos de transiciones recomendadas según el contexto

| Pantalla destino | Transición ideal | Razón pedagógica |
| :--- | :--- | :--- |
| Detalle de pedido | `SlideTransition` horizontal | Sensación espacial de avanzar en una tarjeta o túnel |
| Modal o selector de filtros | `SlideTransition` vertical | Metáfora de cajón o bottom-sheet que sube de la base |
| Cambio de pestaña en navbar | `FadeTransition` rápida (150ms) | Cambios de contexto sutiles sin saturar la vista |
| Foto de restaurante a detalle | `Hero` widget compartido | Continuidad visual cinematográfica del mismo elemento |

Con este nivel de dominio de GoRouter, el flujo de navegación de la aplicación de Delivery Lab se comporta como una aplicación móvil de alta gama de Silicon Valley.
