---
{
  "id": "FLUT09-L01",
  "moduleId": "FLUT09",
  "order": 1,
  "method": "legacy",
  "slug": "conexion-a-la-api-quarkus-con-dio-jwt-bearer-hive-y-flutter-secure-storage",
  "title": "Conexión a la API Quarkus con Dio, JWT Bearer, Hive y flutter_secure_storage",
  "summary": "Implementa un cliente HTTP profesional con Dio, interceptores de inyección y refresco automático de JWT, almacenamiento seguro en Keystore/Keychain y caché de alto rendimiento con Hive.",
  "estimatedMinutes": 25,
  "objectives": [
    "Dominar los fundamentos conceptuales y prácticos de Conexión a la API Quarkus con Dio, JWT Bearer, Hive y flutter_secure_storage.",
    "Implementar soluciones robustas y testeables en el ecosistema móvil de Delivery Lab.",
    "Evitar errores comunes de concurrencia, renderizado y gestión de memoria."
  ],
  "prerequisites": [
    "FLUT08-L03"
  ],
  "activities": [
    {
      "id": "flut09-l01-act01",
      "kind": "predict",
      "prompt": "Añadir de forma transparente la cabecera Authorization: Bearer <token> a todas las peticiones salientes hacia el backend de Delivery Lab. Crea una subclase de Interceptor e implementa onRequest obteniendo el token de secureStorage y agregándolo a options.headers['Authorization'].",
      "hints": [
        "final token = await secureStorage.read(key: 'jwt_token');",
        "if (token != null) options.headers['Authorization'] = 'Bearer $token';",
        "handler.next(options) permite que la solicitud continúe su ciclo normal."
      ]
    },
    {
      "id": "flut09-l01-act02",
      "kind": "explain",
      "prompt": "Guardar de forma cifrada el token de refresco y el ID del repartidor utilizando Keychain en iOS y Keystore con AES en Android. Usa una instancia de FlutterSecureStorage para escribir y leer de forma asíncrona un token de autenticación.",
      "hints": [
        "final token = await storage.read(key: 'refresh_token');",
        "Para eliminarlo en logout: await storage.delete(key: 'refresh_token');",
        "Nunca uses SharedPreferences para contraseñas o tokens ya que guarda en XML/plist en texto plano."
      ]
    },
    {
      "id": "flut09-l01-act03",
      "kind": "debug",
      "prompt": "Permitir que la app abra el menú de restaurantes instantáneamente en modo offline guardando objetos en una caja Hive. Abre una Box tipada en Hive y guarda una lista de categorías serializadas en JSON para acceso offline.",
      "hints": [
        "await box.put('categories', jsonCategories);",
        "final cached = box.get('categories');",
        "Hive es una base de datos NoSQL pura en Dart basada en Binary Key-Value de altísima velocidad."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "dio package documentation",
      "url": "https://pub.dev/packages/dio",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "flutter_secure_storage package",
      "url": "https://pub.dev/packages/flutter_secure_storage",
      "version": "3.x",
      "kind": "reference",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Fetch data from the internet",
      "url": "https://docs.flutter.dev/cookbook/networking/fetch-data",
      "version": "3.x",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Cuáles son las ventajas de Dio frente al cliente http estándar de Dart para un entorno de producción?",
    "¿Cómo maneja un interceptor de Dio el error HTTP 401 Unauthorized para renovar el token y reintentar la petición original?",
    "¿Por qué es una falla crítica de seguridad guardar tokens JWT en SharedPreferences en lugar de flutter_secure_storage?",
    "¿Qué beneficios de rendimiento ofrece Hive frente a SQLite en consultas frecuentes de clave-valor para interfaces móviles?"
  ],
  "visualization": {
    "type": "flutter-widget",
    "fixture": "flut09-l01"
  }
}
---

# Conexión a la API Quarkus con Dio, JWT Bearer, Hive y flutter_secure_storage

Una aplicación móvil no es una isla: vive conectada a microservicios en la nube. En Delivery Lab, la aplicación de Flutter consume la API REST construida en Quarkus sobre Google Cloud Run.

Para conectar ambas partes con solidez industrial, implementaremos:
1. **Dio**: Cliente HTTP con interceptores, timeouts, reintentos y cancelación de peticiones.
2. **FlutterSecureStorage**: Almacenamiento con cifrado de hardware en iOS (Keychain) y Android (KeyStore/EncryptedSharedPreferences).
3. **Hive**: Base de datos NoSQL ultrarrápida escrita puramente en Dart para caché offline instantáneo.

---

## 1. El cliente `Dio` con Interceptor de Autenticación

En aplicaciones profesionales, **nunca** debes escribir manualmente `headers: {'Authorization': 'Bearer ...'}` en cada endpoint. Un **Interceptor** centraliza la seguridad y los logs:

```
Petición saliente
       │
       ▼
┌────────────────────────────────────────────────────────┐
│              AuthInterceptor (onRequest)               │
│  - Lee JWT de FlutterSecureStorage                      │
│  - Inyecta Authorization: Bearer <token>               │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
                  Backend API Quarkus
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│              AuthInterceptor (onError)                 │
│  - ¿Fue error 401? -> Renueva token con refresh_token  │
│  - Reintenta la petición original con el nuevo token   │
└────────────────────────────────────────────────────────┘
```

### Implementación del cliente de producción

```dart
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiClient {
  final Dio dio;
  final FlutterSecureStorage secureStorage;

  ApiClient({required this.secureStorage})
      : dio = Dio(
          BaseOptions(
            baseUrl: 'https://api.deliverylab.dev/v1',
            connectTimeout: const Duration(seconds: 10),
            receiveTimeout: const Duration(seconds: 10),
            headers: {'Accept': 'application/json'},
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await secureStorage.read(key: 'jwt_token');
          if (token != null) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          return handler.next(options);
        },
        onError: (DioException error, handler) async {
          // Si el token expiró (401), intentamos refrescarlo automáticamente
          if (error.response?.statusCode == 401) {
            final refreshToken = await secureStorage.read(key: 'refresh_token');
            if (refreshToken != null) {
              try {
                // Instancia limpia para no crear bucle de interceptores
                final refreshDio = Dio(BaseOptions(baseUrl: options.baseUrl));
                final response = await refreshDio.post('/auth/refresh', data: {
                  'refreshToken': refreshToken,
                });

                final newToken = response.data['accessToken'];
                await secureStorage.write(key: 'jwt_token', value: newToken);

                // Reintentar la petición original con el nuevo token
                error.requestOptions.headers['Authorization'] = 'Bearer $newToken';
                final clonedRequest = await dio.fetch(error.requestOptions);
                return handler.resolve(clonedRequest);
              } catch (e) {
                // Falló el refresh: forzar cierre de sesión
                await secureStorage.deleteAll();
              }
            }
          }
          return handler.next(error);
        },
      ),
    );
  }
}
```

---

## 2. Almacenamiento seguro vs Almacenamiento rápido

| Caso de uso | Herramienta | Mecanismo de seguridad | Velocidad |
| :--- | :--- | :--- | :--- |
| Token JWT, contraseña, datos bancarios | `flutter_secure_storage` | Cifrado por hardware (Keychain / Keystore) | ~10-30 ms (asíncrono) |
| Menú de restaurantes, categorías, caché offline | `Hive` | Archivo binario indexado en memoria | < 1 ms (síncrono/microsegundos) |
| Preferencias de tema visual (oscuro/claro) | `shared_preferences` | Archivo XML / plist sin cifrar | ~5 ms |

---

## 3. Caché offline con Hive

Hive permite consultar datos cacheados instantáneamente mientras la red carga en segundo plano (patrón **Cache-Then-Network**):

```dart
import 'package:hive_flutter/hive_flutter.dart';

class CatalogRepository {
  final ApiClient apiClient;
  late final Box _cacheBox;

  CatalogRepository(this.apiClient);

  Future<void> init() async {
    _cacheBox = await Hive.openBox('catalog_cache');
  }

  Future<List<MenuItem>> getMenu() async {
    // 1. Si hay datos en caché local, devuélvelos de inmediato
    if (_cacheBox.containsKey('menu_items')) {
      final List raw = _cacheBox.get('menu_items');
      return raw.map((json) => MenuItem.fromJson(Map<String, dynamic>.from(json))).toList();
    }

    // 2. Si no hay caché, consulta el backend
    final response = await apiClient.dio.get('/menu');
    final data = response.data as List;

    // 3. Guarda en disco para la próxima visita
    await _cacheBox.put('menu_items', data);

    return data.map((json) => MenuItem.fromJson(json)).toList();
  }
}
```

Combinando Dio, SecureStorage y Hive, la aplicación de Delivery Lab garantiza seguridad de nivel bancario y tiempos de carga instantáneos aun bajo redes 3G intermitentes.
