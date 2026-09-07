---
{
  "id": "FLUT03-L02",
  "moduleId": "FLUT03",
  "order": 2,
  "method": "legacy",
  "slug": "flutter-cli-diagnostico-y-anatomia-de-un-proyecto",
  "title": "Flutter CLI: diagnóstico con doctor y estructura de proyectos",
  "summary": "Domina las herramientas de línea de comandos de Flutter: verificación del entorno con flutter doctor, comandos esenciales de compilación y disección de cada archivo del proyecto.",
  "estimatedMinutes": 30,
  "objectives": [
    "Ejecutar e interpretar el reporte de diagnóstico de 'flutter doctor -v' para resolver problemas de SDKs, licencias de Android y Xcode.",
    "Comprender la anatomía completa de un proyecto Flutter (android/, ios/, web/, lib/, test/, pubspec.yaml).",
    "Dominar los comandos fundamentales del CLI: flutter create, flutter pub get, flutter run, flutter clean y flutter build.",
    "Configurar assets estáticos (imágenes, iconos, tipografías personalizadas) en pubspec.yaml."
  ],
  "prerequisites": [
    "FLUT03-L01"
  ],
  "activities": [
    {
      "id": "flutter-doctor-licenses",
      "kind": "predict",
      "prompt": "Al ejecutar 'flutter doctor' por primera vez en una máquina nueva, recibes una X roja en: '[!] Android toolchain - some Android licenses not accepted'. ¿Qué comando específico debes ejecutar en la terminal para solucionarlo?",
      "hints": [
        "Debes ejecutar: 'flutter doctor --android-licenses'.",
        "El comando te mostrará los acuerdos de licencia del SDK de Android uno por uno para que presiones 'y' (yes) y los aceptes.",
        "Hasta que las licencias no se acepten, Flutter no podrá compilar APKs ni conectar con emuladores de Android."
      ]
    },
    {
      "id": "flutter-clean-cache-fix",
      "kind": "explain",
      "prompt": "¿Cuándo y por qué es necesario ejecutar 'flutter clean' y qué carpetas temporales elimina del proyecto?",
      "hints": [
        "Se ejecuta cuando hay errores extraños de compilación tras actualizar paquetes, cambiar ramas de Git o modificar código nativo en android/ o ios/.",
        "Elimina las carpetas de caché compilada: 'build/' y las cachés temporales de Gradle/CocoaPods.",
        "Tras ejecutar flutter clean, siempre se debe ejecutar 'flutter pub get' antes de volver a lanzar la app."
      ]
    },
    {
      "id": "assets-yaml-declaration-debug",
      "kind": "debug",
      "prompt": "Colocaste una imagen en 'assets/images/delivery_logo.png' pero tu código 'Image.asset(\"assets/images/delivery_logo.png\")' arroja un error en tiempo de ejecución: 'Unable to load asset'. ¿Qué línea olvidaste agregar en el archivo pubspec.yaml?",
      "hints": [
        "En pubspec.yaml debes declarar la carpeta bajo la sección flutter: 'flutter: assets: - assets/images/'.",
        "La indentación de YAML es estricta: dos espacios exactos debajo de 'flutter:'.",
        "Sin esta declaración, Flutter no empaqueta los archivos binarios dentro del APK o IPA final."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "Flutter CLI Reference",
      "url": "https://docs.flutter.dev/reference/flutter-cli",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Flutter Project Structure",
      "url": "https://docs.flutter.dev/get-started/test-drive",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuál es el rol de la carpeta 'lib/' frente a las carpetas nativas 'android/' e 'ios/' en un proyecto de Flutter?",
    "¿Por qué es indispensable que el archivo de entrada principal de la aplicación se llame obligatoriamente 'lib/main.dart'?",
    "¿Cuál es la diferencia entre compilar en modo debug ('flutter run --debug') vs modo release ('flutter build apk --release') en cuanto a rendimiento y tamaño del binario?",
    "¿Cómo permite el archivo '.gitignore' estándar de Flutter evitar subir gigabytes de artefactos compilados temporales a tu repositorio?"
  ]
}
---

## 1. El Diagnóstico del Entorno: `flutter doctor`

Antes de escribir una sola línea de código en Flutter, tu estación de trabajo debe estar verificada. El comando por excelencia es:

```bash
flutter doctor -v
```

Este comando inspecciona:
* **Flutter SDK**: Versión instalada, canal (stable, beta) y ubicación en disco.
* **Android Toolchain**: Versión del SDK de Android, Java JDK y estado de las licencias.
* **Xcode (en macOS)**: Para compilar apps de iPhone e iPad.
* **Chrome**: Para depuración en web.
* **Connected Devices**: Dispositivos físicos conectados por USB o emuladores activos.

---

## 2. Anatomía de un Proyecto Flutter

Cuando ejecutas `flutter create delivery_app`, se genera la siguiente estructura:

```
delivery_app/
├── android/            # Proyecto nativo de Android (Gradle, Kotlin, Manifest)
├── ios/                # Proyecto nativo de iOS (Xcode, Swift, Podfile)
├── web/                # Contenedor HTML/JS para navegadores
├── lib/                # 👈 ¡AQUÍ VIVE TODO TU CÓDIGO DART!
│   └── main.dart       # Punto de entrada de la app
├── test/               # Pruebas unitarias y de widgets
├── assets/             # Imágenes, iconos y fuentes tipográficas (creada por ti)
├── pubspec.yaml        # Metadatos del proyecto y dependencias
└── pubspec.lock        # Registro congelado de versiones exactas
```

---

## 3. Comandos Esenciales de la Línea de Comandos

| Comando | Función | Cuándo Usarlo |
| :--- | :--- | :--- |
| **`flutter create <nombre>`** | Genera un proyecto nuevo con la plantilla oficial. | Al iniciar un módulo o app. |
| **`flutter pub get`** | Descarga las dependencias declaradas en `pubspec.yaml`. | Tras agregar paquetes como `dio` o `riverpod`. |
| **`flutter run`** | Compila y arranca la app en el dispositivo seleccionado con Hot Reload. | Durante el desarrollo diario. |
| **`flutter clean`** | Elimina la carpeta `build/` y cachés temporales. | Ante errores inexplicables de compilación. |
| **`flutter build apk`** | Genera el binario optimizado para producción en Android. | Para subir a la Play Store o distribuir a testers. |

---

## 4. Declarando Assets en `pubspec.yaml`

A diferencia de la web donde las imágenes se descargan por URL, en una app móvil los iconos de la marca y logotipos deben estar incluidos dentro del paquete descargado para que se muestren instantáneamente sin internet:

```yaml
flutter:
  uses-material-design: true

  # Declaración de recursos estáticos
  assets:
    - assets/images/
    - assets/icons/delivery_scooter.svg
```

> [!IMPORTANT]
> Recuerda que cada vez que agregues o renombres una imagen dentro de la carpeta `assets/`, debes reiniciar la app con **Hot Restart** o detener el proceso y volver a correr `flutter run`, ya que el empaquetador de assets solo los vincula al compilar el binario nativo.
