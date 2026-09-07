---
{
  "id": "AUTH01-L03",
  "moduleId": "AUTH01",
  "order": 3,
  "method": "legacy",
  "slug": "oauth-20-y-openid-connect-incidente",
  "title": "Incidente: Fuga de llaves JSON vs Federación OIDC (Workload Identity)",
  "summary": "Análisis post-mortem de la filtración de una clave estática de Service Account en CI/CD y la migración a autenticación federada OIDC sin secretos.",
  "estimatedMinutes": 45,
  "objectives": [
    "Diagnosticar los riesgos críticos de almacenar llaves de larga duración (Service Account JSON Keys) en GitHub Secrets.",
    "Comprender la arquitectura de federación OIDC (Workload Identity Federation) donde los runners de CI obtienen credenciales efímeras sin secretos estáticos.",
    "Configurar restricciones de seguridad basadas en claims (repo, branch, event) para impedir que forks maliciosos asuman identidades de producción."
  ],
  "prerequisites": [
    "AUTH01-L02"
  ],
  "activities": [
    {
      "id": "diagnostica-incidente",
      "kind": "debug",
      "prompt": "Un pull request enviado desde un fork público modificó un script de pruebas para volcar las variables de entorno en los logs de GitHub Actions, capturando la variable GCP_SA_KEY. ¿Por qué una clave JSON descargada de la consola cloud es una bomba de tiempo?",
      "hints": [
        "Una Service Account Key en formato JSON es una credencial simétrica privada permanente: no tiene fecha de expiración automática.",
        "Cualquiera con esa clave puede ejecutar gcloud auth activate-service-account desde cualquier parte del mundo.",
        "Si no hay observabilidad estricta, el atacante puede mantener acceso clandestino durante meses sin que nadie lo note hasta recibir la factura."
      ]
    },
    {
      "id": "argumenta-correccion",
      "kind": "explain",
      "prompt": "Explica cómo la federación OIDC (Workload Identity) elimina por completo la necesidad de guardar contraseñas o archivos JSON en los secretos del repositorio.",
      "hints": [
        "GitHub Actions genera un token JWT nativo firmado criptográficamente para cada ejecución de un job (usando la cabecera 'permissions: id-token: write').",
        "El proveedor de nube (GCP/AWS) verifica la firma pública de GitHub y comprueba el claim 'sub' (ej: 'repo:mi-org/delivery-lab:ref:refs/heads/main').",
        "Si coincide, le concede una credencial federada temporal que caduca automáticamente en 60 minutos: ya no existe ningún archivo secreto que pueda ser filtrado."
      ]
    },
    {
      "id": "transfiere-regla",
      "kind": "transfer",
      "prompt": "Formula la condición de atributo (attribute_condition) en el Identity Pool para garantizar que solo la rama 'main' y nunca un Pull Request de un tercero pueda desplegar en Cloud Run.",
      "hints": [
        "Exigir en la condición: 'assertion.repository == \"tu-organizacion/delivery-lab\" && assertion.ref == \"refs/heads/main\"'.",
        "Si un job corre por un pull_request, el claim ref será 'refs/pull/123/merge' y la política de la nube denegará el intercambio de tokens de inmediato.",
        "Esto bloquea el ataque clásico de ejecución de código malicioso mediante PRs a repositorios de código abierto."
      ]
    }
  ],
  "officialRefs": [
    {
      "label": "GitHub Docs — About security hardening with OpenID Connect",
      "url": "https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/about-security-hardening-with-openid-connect",
      "version": "latest",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    },
    {
      "label": "Google Cloud — Workload Identity Federation with GitHub Actions",
      "url": "https://cloud.google.com/iam/docs/workload-identity-federation-with-other-providers",
      "version": "latest",
      "kind": "guide",
      "lastVerified": "2026-08-25"
    }
  ],
  "reviewPrompts": [
    "¿Por qué Google Cloud recomienda deshabilitar la creación de claves de Service Account mediante Organization Policies?",
    "¿Qué permiso especial de GitHub Actions es obligatorio para que el runner pueda emitir un token OIDC?",
    "¿Qué claim del ID Token de GitHub garantiza que el código proviene de tu repositorio exacto y no de otro usuario de GitHub?",
    "¿Cómo previene la condición 'assertion.ref' que un pull request de un colaborador no autorizado despliegue en producción?"
  ],
  "visualization": {
    "type": "jwt-inspector",
    "fixture": "auth01"
  }
}
---

## 1. El Incidente: La Factura de $14,000 en Criptominería

El sábado a las 06:00 AM, el director de tecnología recibió una llamada urgente del equipo de seguridad de Google Cloud: se habían aprovisionado 64 máquinas virtuales con GPUs en una región inusual (us-central1 y asia-east1) ejecutando procesos de minería de Monero.

```
[INCIDENT TIMELINE]
02:10 UTC: Un desarrollador sube un workflow a GitHub con la variable ${{ secrets.GCP_CREDENTIALS }}.
03:45 UTC: Un test de integración fallido imprime el contenido de process.env en stderr.
04:02 UTC: Bots de escaneo de GitHub detectan la clave privada en los logs públicos del pipeline.
04:15 UTC: El atacante descarga la clave JSON y toma control de la Service Account del proyecto.
06:00 UTC: Costo acumulado antes de la contención: $14,250 USD.
```

---

## 2. Causa Raíz: La Vulnerabilidad de los Secretos Estáticos

Durante años, el patrón estándar para desplegar desde GitHub Actions a Cloud Run era:
1. Ir a la consola de GCP y crear una *Service Account*.
2. Hacer clic en **"Crear clave JSON"** y descargar un archivo como `key-production-8492.json`.
3. Pegar el texto del JSON en `Settings ➔ Secrets ➔ Actions` en GitHub.

### ¿Por qué este modelo es peligroso?
* **Vida infinita:** La clave JSON no tiene caducidad automática; es válida durante 10 años a menos que alguien la borre a mano.
* **Difícil de rotar:** Si rotas la clave, rompes los despliegues de todos los repositorios que la usan al mismo tiempo.
* **Superficie de exposición:** Cualquier persona con permiso de administrador en el repositorio o cualquier script malicioso ejecutado en un paso del pipeline puede exfiltrarla.

---

## 3. La Solución Moderna: OpenID Connect (Keyless Authentication)

Con la llegada del estándar **OpenID Connect (OIDC) en GitHub Actions**, ya no es necesario guardar ningún secreto en GitHub:

```
[GitHub Actions Runner]                   [Google Cloud Security Token Service]
           |                                                   |
           |-- 1. Solicita ID Token OIDC a GitHub ------------>|
           |      (JWT firmado por GitHub)                     |
           |                                                   |
           |-- 2. Envía el JWT a Google Cloud ----------------->|
           |      "Soy el repo mi-org/delivery-lab             |
           |       corriendo en la rama main"                  |
           |                                                   | (GCP valida la firma pública
           |                                                   |  en https://token.actions.githubusercontent.com)
           |<- 3. Devuelve Access Token temporal de GCP -------| (Caduca en 60 minutos)
           |      (Sin ninguna clave estática en juego)        |
```

### Anatomía del ID Token emitido por GitHub
Cuando tu pipeline solicita un token OIDC, GitHub genera un JWT con claims verificables que ningún atacante puede falsificar:

```json
{
  "iss": "https://token.actions.githubusercontent.com",
  "sub": "repo:mi-empresa/delivery-lab:ref:refs/heads/main",
  "aud": "https://iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/github-pool/providers/github-provider",
  "repository": "mi-empresa/delivery-lab",
  "repository_owner": "mi-empresa",
  "ref": "refs/heads/main",
  "actor": "octocat",
  "workflow": "Deploy to Cloud Run",
  "exp": 1735693800
}
```

---

## 4. Implementación en GitHub Actions: Código Seguro

Para usar federación OIDC en tu workflow de GitHub Actions, solo requieres dos configuraciones:

### 1. Habilitar el permiso `id-token: write`
Sin este permiso, el runner no tiene autorización para contactar al servidor OIDC de GitHub:

```yaml
name: Deploy to Cloud Run
on:
  push:
    branches: [ main ]

permissions:
  contents: read
  id-token: write # ¡Obligatorio para que GitHub emita el token JWT!

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout código
        uses: actions/checkout@v4

      - name: Autenticación federada con Google Cloud (Sin secretos)
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: 'projects/123456/locations/global/workloadIdentityPools/github-pool/providers/github-provider'
          service_account: 'cloud-run-deployer@mi-proyecto.iam.gserviceaccount.com'

      - name: Desplegar en Cloud Run
        run: |
          gcloud run deploy mi-servicio \
            --image gcr.io/mi-proyecto/app:latest \
            --region us-central1
```

### 2. Restricción en la Política de la Nube (Attribute Condition)
En la configuración del Pool de Google Cloud, jamás dejes la condición vacía. Exige siempre que el repositorio coincida exactamente:

```bash
--attribute-condition="assertion.repository == 'mi-empresa/delivery-lab' && assertion.ref == 'refs/heads/main'"
```

Si alguien hace un fork de tu proyecto y ejecuta el pipeline desde su cuenta personal de GitHub, el token OIDC que presentará tendrá `assertion.repository == 'hacker/delivery-lab'`. Google Cloud evaluará la condición, **rechazará la petición inmediatamente** y no otorgará ningún acceso.
