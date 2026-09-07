---
{
  "id": "FLUT03-L01",
  "moduleId": "FLUT03",
  "order": 1,
  "method": "legacy",
  "slug": "ecosistema-movil-android-ios-y-permisos",
  "title": "El ecosistema móvil: Android, iOS, emuladores y permisos",
  "summary": "Comprende cómo operan los sistemas operativos móviles Android (ART) e iOS (Cocoa Touch), ciclo de vida del proceso móvil, emuladores y gestión de permisos del sistema.",
  "estimatedMinutes": 30,
  "objectives": [
    "Diferenciar la arquitectura de ejecución de Android (Linux Kernel, Android Runtime ART) frente a iOS (Darwin, Cocoa Touch).",
    "Analizar el ciclo de vida del proceso de una app móvil: Foreground (activo), Background (segundo plano), Paused y Terminated por el OS por falta de memoria.",
    "Comparar emuladores / simuladores frente a dispositivos físicos reales (sensores de GPS, cámara y batería).",
    "Configurar permisos de usuario obligatorios en AndroidManifest.xml (Android) e Info.plist (iOS) para geolocalización y notificaciones."
  ],
  "prerequisites": [
    "FLUT02-L03"
  ],
  "activities": [
    {
      "id": "android-vs-ios-permissions",
      "kind": "predict",
      "prompt": "En una app de reparto solicitas la ubicación GPS del usuario. Si olvidas declarar la clave 'NSLocationWhenInUseUsageDescription' en el archivo Info.plist de iOS, ¿qué ocurre en el momento en que la app solicita el permiso?",
      "hints": [
        "En iOS, Apple es estricta con la privacidad: si intentas solicitar un permiso de hardware sin haber explicado en Info.plist por qué lo necesitas, el sistema operativo cierra la app inmediatamente (crash).",
        "En Android, si omites el permiso en AndroidManifest.xml, la API de geolocalización simplemente arroja un error SecurityException.",
        "Ambos sistemas operativos exigen declarar explícitamente la justificación del permiso antes de compilar."
      ]
    },
    {
      "id": "mobile-os-app-lifecycle",
      "kind": "explain",
      "prompt": "¿Por qué el sistema operativo móvil puede destruir el proceso de tu aplicación en cualquier momento cuando el usuario recibe una llamada telefónica o abre un juego pesado?",
      "hints": [
        "Los dispositivos móviles tienen recursos de memoria RAM y batería estrictamente limitados.",
        "Cuando una app pasa a Background (segundo plano), el OS reduce su prioridad de CPU.",
        "Si la memoria disponible baja de un umbral crítico, el OS mata el proceso sin previo aviso; por eso la app debe guardar su estado en disco frecuentemente."
      ]
    },
    {
      "id": "emulator-vs-physical-device",
      "kind": "debug",
      "prompt": "Un desarrollador afirma que 'si la app corre perfecta en el emulador de Android de su laptop con 32 GB de RAM, seguro correrá perfecta en cualquier teléfono'. ¿Cuáles son los dos errores fatales de esta afirmación?",
      "hints": [
        "El emulador de la computadora utiliza la CPU x86_64 y GPU potente de la máquina de escritorio, enmascarando caídas de frames.",
        "Los teléfonos reales de gama media usan procesadores ARM con estrangulamiento térmico (thermal throttling), menos RAM y baterías que se degradan con renderizado ineficiente.",
        "Siempre se debe perfilar en hardware físico real antes del lanzamiento a producción."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter Platform Specific Configuration",
      "url": "https://docs.flutter.dev/deployment/android",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter iOS Deployment and Permissions",
      "url": "https://docs.flutter.dev/deployment/ios",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es la diferencia entre un Emulador de Android (que emula hardware completo) y un Simulador de iOS (que simula el entorno de software sobre macOS)?",
    "¿Cómo gestiona Flutter la ejecución de código nativo sin usar un puente JavaScript lento como React Native?",
    "¿Por qué los permisos en tiempo de ejecución (Runtime Permissions) deben solicitarse justo en el momento en que el usuario necesita la función y no al abrir la app por primera vez?",
    "¿Qué rol cumple el motor gráfico Impeller en iOS y Android para erradicar los tirones de compilación de shaders (Shader Jank)?"
  ]
}
---

## 1. El Ecosistema Móvil: No es la Web

Programar para teléfonos inteligentes (smartphones) introduce desafíos que no existen en el desarrollo web tradicional:
1. **Memoria RAM limitada**: Si tu app consume 500 MB de RAM, el sistema operativo la matará para proteger al teléfono.
2. **Consumo de Batería**: Mantener el sensor GPS activo sin control vacía la batería del usuario en 2 horas, provocando que desinstalen la app.
3. **Pérdida de Conectividad**: Los usuarios entran a túneles, sótanos o ascensores. La app debe tolerar desconexiones sin congelarse.

---

## 2. Android vs iOS: Dos Mundos Bajo el Capó

```
┌───────────────────────────────────────────┐      ┌───────────────────────────────────────────┐
│              ANDROID (Google)             │      │                iOS (Apple)                │
├───────────────────────────────────────────┤      ├───────────────────────────────────────────┤
│ • Núcleo: Linux Kernel                    │      │ • Núcleo: XNU / Darwin                    │
│ • Runtime: Android Runtime (ART / AOT)    │      │ • Framework: Cocoa Touch                  │
│ • Manifiesto: AndroidManifest.xml         │      │ • Configuración: Info.plist               │
│ • Firma: Keystore (.jks) / Android App B. │      │ • Firma: Provisioning Profiles & Certs    │
└───────────────────────────────────────────┘      └───────────────────────────────────────────┘
```

Flutter no traduce tus widgets a vistas nativas de Android (XML) ni de iOS (UIKit).  
Flutter compila tu código Dart directamente a **código máquina nativo ARM** y dibuja cada píxel usando su motor gráfico C++ de alto rendimiento (**Impeller**), garantizando 60/120 fps constantes en ambas plataformas.

---

## 3. Ciclo de Vida del Proceso Móvil

Un usuario de Delivery recibe una llamada telefónica mientras revisa su carrito de compras. ¿Qué le ocurre a la app?

```
[ Resumed / Active ]  ──(Entra llamada)──>  [ Inactive ]
         │                                       │
  (Vuelve a la app)                        (Abre otra app)
         │                                       ▼
         └───────────────────────────────  [ Paused / Background ]
                                                 │
                                           (Falta de RAM)
                                                 ▼
                                           [ Detached / Muerto ]
```

* **Resumed**: La aplicación está visible en pantalla y recibe toques del usuario.
* **Paused**: La aplicación está oculta en segundo plano. El sistema congela las animaciones.
* **Detached**: El sistema operativo destruyó el proceso de la app para liberar memoria. Cuando el usuario regrese, la app arrancará desde cero; si no persististe el carrito en `Hive` o `SecureStorage`, el usuario perderá su orden.

---

## 4. Configuración de Permisos del Sistema

Para acceder a hardware sensible (como la ubicación GPS del repartidor):

### En Android: `android/app/src/main/AndroidManifest.xml`
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Permiso para rastreo de pedidos -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
```

### En iOS: `ios/Runner/Info.plist`
```xml
<dict>
    <!-- Justificación obligatoria para la App Store -->
    <key>NSLocationWhenInUseUsageDescription</key>
    <string>Necesitamos tu ubicación exacta para calcular la ruta de entrega más rápida a tu domicilio.</string>
</dict>
```
