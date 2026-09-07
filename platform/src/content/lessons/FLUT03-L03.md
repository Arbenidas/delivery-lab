---
{
  "id": "FLUT03-L03",
  "moduleId": "FLUT03",
  "order": 3,
  "method": "legacy",
  "slug": "punto-de-entrada-runapp-y-hot-reload-vs-hot-restart",
  "title": "Punto de entrada: main, runApp y Hot Reload vs Hot Restart",
  "summary": "Aprende cómo arranca una app de Flutter: inicialización con main(), enlace de widgets con runApp(), MaterialApp (Material 3) y el superpoder de Hot Reload frente a Hot Restart.",
  "estimatedMinutes": 30,
  "objectives": [
    "Configurar la función main() con WidgetsFlutterBinding.ensureInitialized() para llamadas asíncronas previas al arranque.",
    "Comprender la función runApp() y cómo infla el primer widget en la raíz de la pantalla.",
    "Configurar MaterialApp con soporte completo para el sistema de diseño Material 3 (ColorScheme.fromSeed).",
    "Diferenciar de forma precisa Hot Reload (inyección de código en sub-segundos preservando estado) de Hot Restart (reinicio de la VM)."
  ],
  "prerequisites": [
    "FLUT03-L02"
  ],
  "activities": [
    {
      "id": "hot-reload-vs-restart-state",
      "kind": "predict",
      "prompt": "Tienes un carrito de compras con 3 pizzas seleccionadas en pantalla. Modificas el color de un botón de azul a verde en el código y presionas Hot Reload ('r'). ¿Qué ocurre con las 3 pizzas del carrito?",
      "hints": [
        "Con Hot Reload ('r'), Flutter inyecta el nuevo código del método build() en la Dart VM en menos de 500 milisegundos PRESERVANDO el estado en memoria.",
        "El botón cambia inmediatamente a color verde, y las 3 pizzas siguen intactas en el carrito.",
        "Si hubieras presionado Hot Restart ('R'), la máquina virtual se reinicia desde main(), borrando el estado del carrito a cero."
      ]
    },
    {
      "id": "widgets-binding-ensure-initialized",
      "kind": "explain",
      "prompt": "¿Por qué es obligatorio llamar a 'WidgetsFlutterBinding.ensureInitialized()' en main() si necesitas inicializar Firebase o abrir una base de datos Hive antes de runApp()?",
      "hints": [
        "Antes de llamar a runApp(), el canal de comunicación nativo entre Dart y el motor C++ del sistema operativo no está inicializado.",
        "Cualquier librería que acceda a hardware o almacenamiento local antes de runApp() fallará con un error crítico.",
        "'WidgetsFlutterBinding.ensureInitialized()' fuerza la inicialización del enlace nativo inmediatamente."
      ]
    },
    {
      "id": "material3-theme-setup-debug",
      "kind": "debug",
      "prompt": "Configura un widget 'MaterialApp' que habilite Material 3 ('useMaterial3: true'), defina una paleta de color semilla naranja ('Colors.deepOrange') y desactive la molesta etiqueta roja de depuración de la esquina superior derecha.",
      "hints": [
        "Usa: 'theme: ThemeData(useMaterial3: true, colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepOrange))'.",
        "Para ocultar la cinta 'DEBUG': 'debugShowCheckedModeBanner: false'.",
        "Material 3 genera automáticamente toda una paleta armónica de 30 colores derivados (primary, onPrimary, surface, etc.)."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter Hot Reload Guide",
      "url": "https://docs.flutter.dev/tools/hot-reload",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Material 3 Design in Flutter",
      "url": "https://docs.flutter.dev/ui/design/material",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Bajo qué circunstancias específicas un cambio en el código NO puede resolverse con Hot Reload y exige obligatoriamente un Hot Restart o reconstrucción completa?",
    "¿Qué rol cumple el widget 'MaterialApp' como proveedor de temas, tipografías y soporte de internacionalización (i18n)?",
    "¿Por qué el motor de Hot Reload de Flutter se considera uno de los mayores multiplicadores de productividad frente al desarrollo nativo con Swift o Kotlin?",
    "¿Cómo permite 'ColorScheme.fromSeed()' crear temas claros y oscuros coherentes con solo indicar un color primario de marca?"
  ]
}
---

## 1. El Arranque: `main()` y `runApp()`

Toda aplicación móvil en Flutter se inicia en el archivo `lib/main.dart`:

```dart
import 'package:flutter/material.dart';

// 1. Punto de entrada del programa
void main() async {
  // Asegura que los canales de comunicación nativos estén listos si haces llamadas asíncronas previas
  WidgetsFlutterBinding.ensureInitialized();

  // 2. runApp infla el widget raíz y lo conecta a la pantalla física del teléfono
  runApp(const DeliveryLabApp());
}
```

---

## 2. Configurando `MaterialApp` con Material 3

`MaterialApp` es el widget envoltorio que define los fundamentos visuales de Google Material Design:

```dart
class DeliveryLabApp extends StatelessWidget {
  const DeliveryLabApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Delivery Lab',
      // Desactiva la banda "DEBUG" en la esquina superior derecha
      debugShowCheckedModeBanner: false,
      // Configuración moderna de Material 3
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: Colors.deepOrange, // Genera automáticamente 30 colores coherentes
          brightness: Brightness.light,
        ),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: Colors.deepOrange,
          brightness: Brightness.dark,
        ),
      ),
      themeMode: ThemeMode.system, // Se adapta al modo claro/oscuro del teléfono del usuario
      home: const HomeScreen(),
    );
  }
}
```

---

## 3. El Superpoder de Flutter: Hot Reload vs Hot Restart

En el desarrollo nativo tradicional (Android Studio con Gradle o Xcode), cambiar el color de un botón o un margen exige recompilar todo el proyecto durante 45 a 90 segundos.  
En Flutter, el desarrollo es casi instantáneo:

| Característica | Hot Reload (`r`) | Hot Restart (`R`) |
| :--- | :--- | :--- |
| **Tiempo de respuesta** | **200 a 400 milisegundos**. | 1 a 2 segundos. |
| **¿Qué le pasa al estado?** | **SE PRESERVA**. Tu carrito, formulario o sesión siguen intactos. | **SE REINICIA**. La app arranca desde cero como si la abrieras de nuevo. |
| **¿Cómo funciona?** | Inyecta el nuevo código de los métodos `build()` en la Dart VM viva. | Recompila el código de inicio y re-ejecuta `main()`. |
| **Cuándo usarlo** | Cambios visuales de UI, estilos, layouts, textos y widgets. | Cambios en `initState()`, variables estáticas, imports o `main()`. |

> [!TIP]
> Si agregas una nueva dependencia en `pubspec.yaml` o modificas archivos nativos en las carpetas `android/` o `ios/`, ni Hot Reload ni Hot Restart funcionarán: debes detener el proceso en la terminal y volver a compilar con `flutter run`.
