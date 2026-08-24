# Delivery Readiness API

API stateless de práctica con Java 21 y Quarkus 3.33.3.1 LTS.

```bash
./mvnw verify
./mvnw quarkus:dev
```

Endpoints:

- `POST /api/readiness`
- `GET /api/version`
- `GET /q/health`

No contiene base de datos, autenticación ni credenciales de Google Cloud. El repositorio personal del capstone añade identidad e infraestructura con `gcloud`.
